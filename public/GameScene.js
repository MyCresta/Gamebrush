import Bullets from './Bullets.js';
import colors from './Constants.js';

class GameScene extends Phaser.Scene {
    constructor() {
        super('gameScene');
        this.colorConstants = colors;
        this.playerVelocity = 400;
        this.superVelocity = 1000;
        this.angle;
        this.cursors;
        this.camera;
        this.wasd;
    }

    preload() {
        this.load.image('sky', './assets/sky.png');
        this.load.image('cann', 'assets/cann.png');
        this.load.image('bullet', 'assets/virus.png');
        this.load.spritesheet('dude', 'assets/dude.png', { frameWidth: 32, frameHeight: 34 });
        this.load.spritesheet('smog', 'assets/smog.png', { frameWidth: 32, frameHeight: 16 });
    }
    
    create() {
        this.add.image(800, 800, 'sky');
        this.bullets = new Bullets(this);
    
        // World bounds
        this.physics.world.bounds.width = 1600;
        this.physics.world.bounds.height = 1600;
    
        //  Our player animations, turning, walking left and walking right.
        this.anims.create({
            key: 'left',
            frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
            frameRate: 10,
            repeat: -1
        });
    
        this.anims.create({
            key: 'turn',
            frames: [ { key: 'dude', frame: 4 } ],
            frameRate: 20
        });
    
        this.anims.create({
            key: 'turnup',
            frames: [ { key: 'dude', frame: 9 } ],
            frameRate: 20
        });
    
        this.anims.create({
            key: 'right',
            frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
            frameRate: 10,
            repeat: -1
        });
    
        this.anims.create({
            key: 'smog',
            frames: this.anims.generateFrameNumbers('smog', { start: 0, end: 8 }),
            frameRate: 10,
            repeat: false
        });
    
        //  Input Events
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({up: 'W',down: 'S',left: 'A',right: 'D'})
    
        // Socket stuff
        var self = this;
        this.socket = io();
        this.otherPlayers = this.physics.add.group();
        this.socket.on('currentPlayers', function (players) {
            Object.keys(players).forEach(function (id) {
                if (players[id].playerId === self.socket.id) {
                    self.addPlayer(self, players[id]);
                } else {
                    self.addOtherPlayers(self, players[id]);
                }
            });
        });
        this.socket.on('newPlayer', function (playerInfo) {
            self.addOtherPlayers(self, playerInfo);
        });
        this.socket.on('disconnect', function (playerId) {
            self.otherPlayers.getChildren().forEach(function (otherPlayer) {
                if (playerId === otherPlayer.playerId) {
                    otherPlayer.destroy();
                }
            });
        });
        this.socket.on('playerMoved', function (playerInfo) {
            self.otherPlayers.getChildren().forEach(function (otherPlayer) {
                if (playerInfo.playerId === otherPlayer.playerId) {
                    otherPlayer.setPosition(playerInfo.x, playerInfo.y);
                }
            });
        });
    
        this.socket.on('bulletFired', function (bullet) {
            let bull = self.bullets.fireBullet(bullet.x, bullet.y, bullet.angle);
            let otherPlayers = self.otherPlayers.getChildren();
            let playersToOverLap = otherPlayers
                .filter(p => p.playerId !== bullet.playerId)
                .filter(p => p.team !== bullet.team);
    
            // If it overlaps to you or any enemy
            self.physics.add.overlap(self.ship, bull, collideFn, null, self);
            self.physics.add.overlap(playersToOverLap, bull, collideFn, null, self);
    
            function collideFn() {
                // You got hit by another players bullet
                bull.setActive(false);
                bull.setVisible(false);
            }
        });
    
        this.blueScoreText = this.add.text(16, 16, '', { fontSize: '24px', fill: this.colorConstants.blue });
        this.redScoreText = this.add.text(16, 48, '', { fontSize: '24px', fill: this.colorConstants.red });
        this.greenScoreText = this.add.text(16, 80, '', { fontSize: '24px', fill: this.colorConstants.green });
        this.purpleScoreText = this.add.text(16, 112, '', { fontSize: '24px', fill: this.colorConstants.purple });
        
        this.setTextStuff(this.blueScoreText);
        this.setTextStuff(this.redScoreText);
        this.setTextStuff(this.greenScoreText);
        this.setTextStuff(this.purpleScoreText);
    
        this.socket.on('scoreUpdate', (scores) => {
            self.blueScoreText.setText('Blue: ' + scores.blue);
            self.redScoreText.setText('Red: ' + scores.red);
            self.greenScoreText.setText('Green: ' + scores.green);
            self.purpleScoreText.setText('Purple: ' + scores.purple);
        });
    
        this.socket.on('starLocation', (starLocation) => {
            if (self.star) self.star.destroy();
            self.star = self.physics.add.image(starLocation.x, starLocation.y, 'cann');
            self.physics.add.overlap(self.ship, self.star, function () {
                this.socket.emit('starCollected');
                this.showCollectAnimation(self, starLocation);
            }, null, self);
        });
    
        // Camera stuff
        this.camera = this.cameras.main;
    
        this.input.on('pointermove', function (pointer) {
            if (this.ship) {
                pointer.x = pointer.worldX;
                pointer.y = pointer.worldY;
                this.angle = Phaser.Math.Angle.BetweenPoints(this.ship, pointer);
            }
        }, this);
        this.input.on('pointerdown', (pointer) => {
            let bull = self.bullets.fireBullet(self.ship.x, self.ship.y, self.angle);
            this.socket.emit('fireBullet', { x: self.ship.x, y: self.ship.y, angle: self.angle });
            let otherTeamPlayers = self.otherPlayers.getChildren().filter(player => player.team !== self.ship.team);
            let collider = self.physics.add.overlap(otherTeamPlayers, bull, collideFn, null, self);
    
            function collideFn() {
                // You hit another player with your bullet
                this.socket.emit('playerHit');
                bull.setActive(false);
                bull.setVisible(false);
                collider.active = false;
            }
        });
    }
    
    update() {
        if (this.ship) {
            let left = this.cursors.left.isDown || this.wasd.left.isDown;
            let right = this.cursors.right.isDown || this.wasd.right.isDown;
            let up = this.cursors.up.isDown || this.wasd.up.isDown;
            let down = this.cursors.down.isDown || this.wasd.down.isDown;
            let space = this.cursors.space.isDown;
    
            let velocity = space ? this.superVelocity : this.playerVelocity;
    
            if (left) {
                this.ship.setVelocityX(-velocity);
                this.ship.anims.play('left', true);
            } else if (right) {
                this.ship.setVelocityX(velocity);
                this.ship.anims.play('right', true);
            } else {
                this.ship.setVelocityX(0);
                this.ship.anims.play('turn', true);
            }
            if (up) {
                this.ship.setVelocityY(-velocity);
                if (!(left || right || down)) {
                    this.ship.anims.play('turnup', true);
                }
            } else if (down) {
                this.ship.setVelocityY(velocity);
            } else {
                this.ship.setVelocityY(0);
            }
    
            // emit player movement
            var x = this.ship.x;
            var y = this.ship.y;
            if (this.ship.oldPosition && (x !== this.ship.oldPosition.x || y !== this.ship.oldPosition.y)) {
                this.socket.emit('playerMovement', { x: this.ship.x, y: this.ship.y });
            }
            
            // save old position data
            this.ship.oldPosition = {
                x: this.ship.x,
                y: this.ship.y,
            };
        }
    }
    
    addPlayer(self, playerInfo) {
        self.ship = self.physics.add.sprite(playerInfo.x, playerInfo.y, 'dude').setOrigin(0.5, 0.5);
        this.setTeamTint(self.ship, playerInfo.team);
        self.ship.team = playerInfo.team;
        self.ship.setCollideWorldBounds(true);
        this.camera.startFollow(self.ship);
    }
    
    addOtherPlayers(self, playerInfo) {
        const otherPlayer = self.add.sprite(playerInfo.x, playerInfo.y, 'dude').setOrigin(0.5, 0.5);
        this.setTeamTint(otherPlayer, playerInfo.team);
        otherPlayer.team = playerInfo.team;
        otherPlayer.playerId = playerInfo.playerId;
        self.otherPlayers.add(otherPlayer);
    }
    
    setTeamTint(player, team) {
        let tint;
        switch (team) {
            case 0: tint = 0x7777ff; break;
            case 1: tint = 0xff5555; break;
            case 2: tint = 0x55ff55; break;
            case 3: tint = 0xff55ff; break;
            default: break;
        }
        player.setTint(tint);
    }
    
    setTextStuff(text) {
        text.setScrollFactor(0);
        text.style.font = 'Arial Black';
        text.style.fontWeight = 'bold';
        text.style.stroke = this.colorConstants.black;
        text.style.strokeThickness = 4;
    }
    
    showCollectAnimation(self, location) {
        const smog = self.physics.add.sprite(location.x, location.y, 'smog');
        smog.anims.play('smog', true);
        setTimeout(() => {
            smog.disableBody(true, true);
        }, 1000);
    }
}

export default GameScene;