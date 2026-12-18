# Custom view files

Put ready-made Football Manager custom view files (`.fmf`) here, for example `fm24-squad-lab.fmf`.

`fm26-squad-lab.fmf` is the FM26 view, built in the game from the column list on the Import tab and exported with Export View. The format is undocumented, so to change it, edit the view in FM26 and export it again rather than editing the file.

Then point the matching game version at it in `js/versions.js`:

```js
fm24: {
  ...
  view: 'views/fm24-squad-lab.fmf'
}
```

The Import tab then shows a download button for that version.
To make a view file: build the view in FM (see the column list on the Import tab), then use Export View from the view menu.
