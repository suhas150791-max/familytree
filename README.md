# Kinfolk Family Tree

A lightweight family-tree app that runs in your browser. Add people with photos, dates, and notes; then connect relatives with plain-language relationship labels.

## Run it

Open `index.html` in a modern browser. No installation, account, or server is needed.

## Privacy and backups

Use **Export / Import** in the top bar:

- **Export to Excel** – downloads `my-family-tree.xlsx` with a **Guide** sheet (step-by-step instructions and allowed relationship words), a **People** sheet (ID, name, date of birth, date of passing, notes), and a **Relationships** sheet (with an automatic “reads as” sentence column).
- **Download Excel template** – the same workbook with a small example family to overwrite.
- **Import from Excel** – validates the file (dates, unique IDs, known relationship words) and lists any problems before changing anything. A successful import replaces the current tree; people with the same name keep their existing photo.
- **Backup / Restore (JSON)** – the full backup including photos.

Photos cannot be stored in Excel; add them in the app with the pencil icon.

The tree is saved in the browser's local storage on this device. Uploaded photos are resized before they are stored with the tree. The app does not upload family information to a server. Clearing browser data can remove the local copy, so keep an export if you want a backup.

## Family relationships

Choose **Connect relatives** and define the relationship from one person's point of view, for example: “Ari is the parent of Sam.” The sentence appears in the tree so the connection is explicit. Parent, child, grandparent, and grandchild connections also determine the generation row; other relationships appear alongside the connected people.