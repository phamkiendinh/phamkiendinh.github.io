---
title: AIDetector
kind: AI & media forensics
summary: A local tool that estimates whether an image, song, piece of writing, video or document was made with generative AI, and shows the evidence behind every verdict.
hue: 262
order: 3
languages: [Python]
stack: [Python, FastAPI, NumPy, Pillow, PyTorch, Hugging Face Transformers, OpenCV, pypdf, python-docx]
highlights:
  - title: Evidence, not just a score
    text: Every verdict lists the signals behind it, from C2PA content credentials to spectral artefacts and writing style.
  - title: Three layers of evidence
    text: Provenance metadata (near-proof), statistical forensics, and optional pretrained classifiers, weighted by how far each can be trusted.
  - title: Five kinds of media
    text: Images, music and voice, text, Word and PDF documents, and video (by sampling frames).
  - title: Private by design
    text: Runs entirely on your own machine. The only network access is the optional one-time model download.
cover:
  src: ../../assets/projects/aidetector/text-result.png
  alt: AIDetector verdict for a pasted article, 90% AI likelihood, with four pieces of writing-style evidence
gallery:
  - src: ../../assets/projects/aidetector/image-result.png
    alt: AIDetector verdict for an image, 99% AI likelihood, settled by embedded Stable Diffusion generation parameters
    caption: A conclusive provenance record (embedded generation parameters) settles the verdict on its own.
---

## The idea

"Was this made by AI?" rarely has a yes-or-no answer, and a detector that only prints a percentage
is hard to trust. AIDetector collects **evidence** from a file, weighs each piece by how reliable
that kind of evidence is, and shows the whole list alongside the verdict. It has a web UI and a
command line, and it runs entirely offline.

## Three layers of evidence

| Layer | Examples |
|---|---|
| **Provenance** (near-proof when present) | C2PA content credentials, IPTC `DigitalSourceType`, Stable Diffusion and ComfyUI generation records, generator names in EXIF/XMP or audio tags (Midjourney, DALL-E, Suno, Udio, Sora…) |
| **Forensics** (statistical) | Upsampling-grid peaks in an image's noise spectrum, sensor noise, the spectral "comb" that neural audio decoders leave, and LLM-style vocabulary, sentence rhythm and chatbot leftovers in text |
| **ML classifiers** (optional) | Hugging Face image, voice and text classifiers, swappable through environment variables |

## How the score works

Each signal adds a log-likelihood ratio, **capped by its trust level** (conclusive, strong, moderate
or weak). The ratios are summed and turned into a likelihood, which maps to five verdicts from
"Likely human-made" to "Likely AI-generated". One conclusive provenance record settles the verdict
on its own. Missing metadata never counts as evidence of human origin, because most platforms strip
metadata on upload.

## Testing it honestly

I calibrated the tool on files I had checked myself, and I wrote the results down, including where
it fails:

- The text heuristics put human essays at 26–36% ("leans human") and recognised formulaic AI posts,
  but a carefully edited AI text can pass.
- The image classifier separates real photos from *anything synthetic*, so it misfires on 3D renders
  and digital art. That is why every classifier is capped at the "moderate" weight.
- Pixel forensics on a re-saved JPEG usually come out *Inconclusive*. That is the honest answer,
  because recompression erases most traces.

The tool says clearly that a score alone should never be used to accuse anyone.
