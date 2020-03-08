import StartScene from './StartScene.js';
import GameScene from './GameScene.js';
import JumperScene from './JumperScene.js';

const startScene = new StartScene();
const gameScene = new GameScene();
const jumperScene = new JumperScene();

const config = {
	type: Phaser.AUTO,
	width: 1280,
	height: 720,
	physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 1300 },
            debug: false
        }
    }
};

const game = new Phaser.Game(config);

game.scene.add('startScene', startScene);
game.scene.add("gameScene", gameScene);
game.scene.add("jumperScene", jumperScene);

game.scene.start('jumperScene');