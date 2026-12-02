declare module "dialog-polyfill" {
  const dialogPolyfill: {
    registerDialog(dialog: HTMLDialogElement): void;
  };

  export default dialogPolyfill;
}
