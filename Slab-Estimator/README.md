# Slab Estimator

Web app to estimate how many slabs a countertop / granite job needs and to build the customer estimate.

- Reads plans and drawings (DXF, OBJ, PDF, images, photos, hand drawings) and separates each piece.
- Piece measurements in inches, area per piece in sq ft.
- Cutting form that nests the pieces to use as few slabs as possible.
- Final price: total area (sq ft) × fabrication rate + slabs needed × slab price (both set by the user).

Source: `index.html` (single file). The full version runs on claude.ai, where data is saved to the account. Opened elsewhere (GitHub Pages or the downloaded file), it saves only in that browser; PDF and backup downloads go straight to the browser's Downloads folder.
