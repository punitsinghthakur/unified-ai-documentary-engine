# Reviewed archival originals

This directory contains the unchanged, previously reviewed Wikimedia Commons originals used by the documentary renderer. Each filename corresponds to a key in [../archive.json](../archive.json). That manifest records the original source page, creator/credit, license and license URL, and SHA-256 for each image, including the CC BY-SA and public domain materials. No image has been modified. Retain the manifest and its attribution when redistributing these originals.

The renderer verifies both byte length and SHA-256 before using an image. A fresh checkout can therefore render the existing archive without requesting these same files from Wikimedia again. Future assets not bundled here may be downloaded from their approved source using bounded, rate-limit-aware retries.
