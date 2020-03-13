import Phaser from "phaser";
import GameScene from "./scenes/GameScene";

const config = {
	type: Phaser.AUTO,
	width: 1280,
    height: 720,
    parent: "content",
	physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 1200 },
            debug: false
        }
    },
    scene: [GameScene]
};

class Client extends Phaser.Game {
    constructor() {
        super(config);
    }
}

export default Client;
