// start.exe: runs the portfolio site locally and opens it in the browser (http://localhost:4321).
// Double-click it, or from a terminal:
//   start.exe            dev server: reloads as you edit, shows draft projects too
//   start.exe preview    build if anything changed, then serve dist\ (what GitHub Pages gets)
//   start.exe build      build dist\ and stop
// Options: --no-browser (print the address instead), --port <n> (default 4321).
// Runs npm install first when package.json or package-lock.json changed. Close the window (or Ctrl+C) to stop.
// start.sh does the same in bash: keep the two in step.
//
// It must sit next to package.json. It is not in public\, so it never ends up on the website.
// Rebuild it after changing this file (C# 5, the compiler that ships with Windows), from the project folder:
//   C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /optimize /target:exe /win32icon:launcher\bio.ico /out:start.exe launcher\start.cs
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text.RegularExpressions;
using System.Threading;

static class Start
{
    const string Astro = "node_modules\\astro\\bin\\astro.mjs";
    static readonly int[] MinNode = { 22, 23, 4 };   // Astro 7's minimum, also in package.json "engines"
    static readonly string[] BuildInputs = { "src", "public", "scripts", "astro.config.mjs", "package.json", "package-lock.json", "tsconfig.json" };

    static volatile bool stopped;
    static bool openBrowser = true;
    static int port = 4321;
    static string url;

    static int Main(string[] args)
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        Directory.SetCurrentDirectory(dir);
        try { Console.Title = "Portfolio site"; } catch (IOException) { /* no console window */ }

        if (!File.Exists(Path.Combine(dir, "package.json")) || !File.Exists(Path.Combine(dir, "astro.config.mjs")))
            return Fail("start.exe must be in the GithubBio folder, next to package.json.");

        string mode = "dev";
        for (int i = 0; i < args.Length; i++)
        {
            string arg = args[i];
            if (arg == "dev" || arg == "preview" || arg == "build") mode = arg;
            else if (arg == "--no-browser") openBrowser = false;
            else if (arg == "--port" && i + 1 < args.Length && int.TryParse(args[i + 1], out port)) i++;
            else return Fail("Usage: start.exe [dev|preview|build] [--no-browser] [--port <n>]");
        }
        url = "http://localhost:" + port;

        string minText = MinNode[0] + "." + MinNode[1] + "." + MinNode[2];
        int[] node = NodeVersion();
        if (node == null)
            return Fail("Node.js " + minText + " or newer is not installed. Get it from https://nodejs.org and run this again.");
        if (!AtLeast(node, MinNode))
            return Fail("Node.js " + node[0] + "." + node[1] + "." + node[2] + " is installed, but the site needs Node.js " + minText + " or newer (https://nodejs.org).");

        if (mode != "build")
        {
            if (SiteUp())
            {
                Console.WriteLine("The site is already running at " + url + "; opening it.");
                OpenBrowser();
                return 0;
            }
            if (PortOpen(port))
                return Fail("Port " + port + " is used by another program. Stop it, or use --port <n>.");
        }

        // Ctrl+C reaches the server too (it stops by itself); this window just waits for it.
        Console.CancelKeyPress += delegate (object s, ConsoleCancelEventArgs e) { stopped = true; e.Cancel = true; };

        string stamp = Path.Combine(dir, "node_modules\\.package-lock.json");
        if (!File.Exists(stamp) || NewerThan(Path.Combine(dir, "package.json"), stamp) || NewerThan(Path.Combine(dir, "package-lock.json"), stamp))
        {
            Console.WriteLine("Installing packages (first run, or package.json changed)...");
            // npm is npm.cmd, so it goes through cmd; it is found on PATH, not in the current folder.
            if (Run("cmd.exe", "/d /s /c \"npm install --no-audit --no-fund\"") != 0)
                return stopped ? 0 : Fail("npm install failed (see above).");
        }
        if (stopped) return 0;

        if (mode == "build")
        {
            if (Run("node", Astro + " build") != 0) return stopped ? 0 : Fail("The build failed (see above).");
            Console.WriteLine("Built dist\\.");
            return 0;
        }
        if (mode == "preview" && NeedsBuild(dir))
        {
            Console.WriteLine("Building the site (sources changed since the last build)...");
            if (Run("node", Astro + " build") != 0) return stopped ? 0 : Fail("The build failed (see above).");
        }
        if (stopped) return 0;

        OpenWhenReady();
        int code = Run("node", Astro + " " + mode + " --port " + port);
        if (code != 0 && !stopped) return Fail("The server stopped with an error (see above).");
        return 0;
    }

    // A build is needed when there is no dist\index.html yet, or when a source or config file is newer than it.
    static bool NeedsBuild(string dir)
    {
        string built = Path.Combine(dir, "dist\\index.html");
        if (!File.Exists(built)) return true;
        foreach (string input in BuildInputs)
        {
            string path = Path.Combine(dir, input);
            if (File.Exists(path) && NewerThan(path, built)) return true;
            if (Directory.Exists(path))
                foreach (string f in Directory.GetFiles(path, "*", SearchOption.AllDirectories))
                    if (NewerThan(f, built)) return true;
        }
        return false;
    }

    static bool NewerThan(string file, string reference)
    {
        return File.Exists(file) && File.GetLastWriteTimeUtc(file) > File.GetLastWriteTimeUtc(reference);
    }

    static bool AtLeast(int[] have, int[] need)
    {
        for (int i = 0; i < 3; i++)
            if (have[i] != need[i]) return have[i] > need[i];
        return true;
    }

    // "node -v" prints e.g. v22.24.0. Returns null when node can't be run.
    static int[] NodeVersion()
    {
        ProcessStartInfo psi = new ProcessStartInfo("node", "-v");
        psi.UseShellExecute = false;
        psi.RedirectStandardOutput = true;
        psi.RedirectStandardError = true;
        psi.CreateNoWindow = true;
        try
        {
            using (Process p = Process.Start(psi))
            {
                p.StandardError.ReadToEndAsync();
                string output = p.StandardOutput.ReadToEnd();
                p.WaitForExit();
                Match m = Regex.Match(output, "v(\\d+)\\.(\\d+)\\.(\\d+)");
                if (!m.Success) return null;
                return new int[] { int.Parse(m.Groups[1].Value), int.Parse(m.Groups[2].Value), int.Parse(m.Groups[3].Value) };
            }
        }
        catch (Exception) { return null; }
    }

    // True when this site answers on the port ("localhost" tries both IPv4 and IPv6, as Astro may use either).
    // The page title is checked, not just the port, so another app on the same port is not mistaken for it.
    static bool SiteUp()
    {
        try
        {
            HttpWebRequest req = (HttpWebRequest)WebRequest.Create(url + "/");
            req.Timeout = 3000;
            req.ReadWriteTimeout = 3000;
            req.Proxy = null;
            using (WebResponse res = req.GetResponse())
            using (StreamReader reader = new StreamReader(res.GetResponseStream()))
                return reader.ReadToEnd().Contains("<title>Dinh Pham");
        }
        catch (Exception) { return false; }
    }

    static bool PortOpen(int port)
    {
        foreach (IPAddress address in new IPAddress[] { IPAddress.Loopback, IPAddress.IPv6Loopback })
        {
            try
            {
                using (TcpClient client = new TcpClient(address.AddressFamily))
                {
                    IAsyncResult attempt = client.BeginConnect(address, port, null, null);
                    if (attempt.AsyncWaitHandle.WaitOne(1000) && client.Connected) return true;
                }
            }
            catch (Exception) { /* closed, or no IPv6 */ }
        }
        return false;
    }

    // Waits on a background thread until the site answers, then opens the browser once.
    static void OpenWhenReady()
    {
        Thread t = new Thread(delegate ()
        {
            for (int i = 0; i < 120 && !stopped; i++)
            {
                if (SiteUp())
                {
                    Console.WriteLine();
                    Console.WriteLine("The site is ready: " + url);
                    Console.WriteLine();
                    OpenBrowser();
                    return;
                }
                Thread.Sleep(1000);
            }
        });
        t.IsBackground = true;
        t.Start();
    }

    static void OpenBrowser()
    {
        if (!openBrowser)
        {
            Console.WriteLine("Open " + url + " in your browser.");
            return;
        }
        try { Process.Start(url); }
        catch (Exception) { Console.WriteLine("Open " + url + " in your browser."); }
    }

    // Runs a program in this console window and returns its exit code (-1 if it could not start).
    static int Run(string file, string arguments)
    {
        ProcessStartInfo psi = new ProcessStartInfo(file, arguments);
        psi.UseShellExecute = false;
        try
        {
            using (Process p = Process.Start(psi))
            {
                p.WaitForExit();
                return p.ExitCode;
            }
        }
        catch (Exception) { return -1; }
    }

    // Keeps a double-clicked window open long enough to read why it stopped.
    static int Fail(string message)
    {
        Console.WriteLine();
        Console.WriteLine(message);
        Console.WriteLine();
        Console.WriteLine("Press any key to close.");
        try { Console.ReadKey(true); } catch (InvalidOperationException) { /* no keyboard: started from a script */ }
        return 1;
    }
}
