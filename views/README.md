# Custom view files

Put ready-made Football Manager custom view files (`.fmf`) here, for example `fm24-squad-lab.fmf`.

Then point the matching game version at it in `js/versions.js`:

```js
fm24: {
  ...
  view: 'views/fm24-squad-lab.fmf'
}
```

The Import tab then shows a download button for that version.
To make a view file: build the view in FM (see the column list on the Import tab), then use Export View from the view menu.
