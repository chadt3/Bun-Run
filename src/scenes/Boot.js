import { makeTextures } from '../art.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    makeTextures(this);
    document.getElementById('loading')?.remove();
    this.scene.start('Title');
  }
}
