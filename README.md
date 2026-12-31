# Paper in Motion

An exhibition of eight works in paint, paper and twine. Open `index.html` in a modern browser to preview the site locally. No installation, build command, or server is required.

## Upload to GitHub

1. Unzip the download. Review the artworks before sharing: some have handwritten names. Use a private repository if you only want to store the project.
2. In your GitHub repository, choose **Add file → Upload files** (or **uploading an existing file** for an empty repository).
3. Drag in the contents of the extracted folder: `index.html`, `styles.css`, `gallery.js`, `README.md`, and the entire `assets` folder. Keep the subfolders intact. Do not upload the ZIP itself.
4. Commit the files to `main`. Check that `index.html` is at the top level, not one folder down.

## Optional: publish with GitHub Pages

GitHub Pages can make the artwork publicly accessible even if the repository is private. The no-index tag is not access control. Skip this step if the gallery should stay private.

If you want the site online and your account supports Pages, go to **Settings → Pages → Build and deployment → Deploy from a branch**. Select `main` and `/(root)`, then **Save**. Use the site link shown in Pages after deployment finishes.

## Editing

- `index.html` contains the page structure. `styles.css` controls its layout and appearance.
- `gallery.js` contains the titles, descriptions, image paths, gallery interactions, and 3D renderer.
- `assets/gallery/` holds lightweight images. `assets/detail/` holds larger versions for the zoom viewer. Keep matching filenames in both folders and update the dimensions in `gallery.js` if the aspect ratio changes.
- `assets/sculpture.js` stores the textured 3D model as embedded data for offline use. `assets/grain.jpg` supplies the wall texture.

The gallery uses relative paths. It can be served at a domain root or in a project subdirectory. No external fonts, analytics, or third-party scripts are needed.
