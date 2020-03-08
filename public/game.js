import StartScene from './StartScene.js';
import GameScene from './GameScene.js';

const startScene = new StartScene();
const gameScene = new GameScene();

const config = {
	type: Phaser.AUTO,
	width: 1024,
	height: 800,
	physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    }
};

const game = new Phaser.Game(config);

game.scene.add('startScene', startScene);
game.scene.add("gameScene", gameScene);

game.scene.start('gameScene');