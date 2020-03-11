class JumperScene extends Phaser.Scene {
    constructor() {
        super('jumperScene');
        this.phaserInput = Phaser.Input.Keyboard;
        this.playerVelocity = 1000;
        this.airAcceleration = 1200;
        this.sneakVelocity = 100;
        this.jumpVelocity = -400;
        this.maxSpeed = 400;
        this.jumping = false;
        this.platforms;
        this.deathZone;
    }

    preload() {
        this.load.spritesheet('castlebg', 'assets/castlebg.png', { frameWidth: 1280, frameHeight: 720 });
        this.load.spritesheet('dude', 'assets/minidude.png', { frameWidth: 16, frameHeight: 16 });
        this.load.image('spikes', 'assets/spikes.png');
        this.load.image('ground3', 'assets/platform3.png');
    }

    create() {
        let background = this.add.sprite(640, 360, 'castlebg');

        this.anims.create({
            key: 'bg',
            frames: this.anims.generateFrameNumbers('castlebg', { start: 0, end: 8 }),
            frameRate: 10,
            repeat: -1
        });
        background.anims.play('bg');

        this.deathZone = this.physics.add.staticGroup();
        this.platforms = this.physics.add.staticGroup();

        this.platforms.create(640, 712, 'spikes');

        this.platforms.create(48, 650, 'ground3');
        this.platforms.create(116, 646, 'ground3');
        this.platforms.create(290, 535, 'ground3');
        this.platforms.create(450, 460, 'ground3');
        this.platforms.create(800, 500, 'ground3');
        this.platforms.create(1000, 390, 'ground3');
        this.platforms.create(1200, 320, 'ground3');
        this.platforms.create(950, 220, 'ground3');
        this.platforms.create(700, 240, 'ground3');
        this.platforms.create(600, 140, 'ground3');
        this.platforms.create(100, 250, 'ground3');

        // Inputs
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({up: 'W',down: 'S',left: 'A',right: 'D'});

        // Socket stuff
        var self = this;
        this.socket = io();
        this.otherPlayers = this.physics.add.staticGroup();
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

        this.createAnimations();
    }

    update() {
        if (this.player) {
            let left = this.cursors.left.isDown || this.wasd.left.isDown;
            let right = this.cursors.right.isDown || this.wasd.right.isDown;
            let up = this.cursors.up.isDown || this.wasd.up.isDown;
            let down = this.cursors.down.isDown || this.wasd.down.isDown;
            let space = this.cursors.space.isDown;
            let shift = this.cursors.shift.isDown;
    
            let velocity = down ? this.sneakVelocity : this.playerVelocity;
    
            // Double jump
            let onTheGround = this.player.body.touching.down;
            let justUp = this.phaserInput.JustUp(this.wasd.up) || this.phaserInput.JustUp(this.cursors.space);
            let justDown = this.phaserInput.JustDown(this.wasd.up) || this.phaserInput.JustDown(this.cursors.space);
            let justRight = this.phaserInput.JustUp(this.wasd.right);

            if (left && right && justRight) {
                console.log('yep');
            }

            if (onTheGround) {
                this.jumps = 3;
                this.jumping = false;
            }
            if (justDown && this.jumps > 0) {
                this.player.setVelocityY(this.jumpVelocity);
                this.jumping = true;
            }
            if (this.jumping && justUp) {
                this.jumps--;
                this.jumping = false;
                this.player.body.setGravityY(1200);
            }
            if (up || space) {
                this.player.body.setGravityY(-400);
            }

            // Left, right and down with animations
            if (left && right && onTheGround) {
                this.player.setVelocityX(0);
                this.player.setAccelerationX(0);
                this.player.anims.play('turn', true);
            } else if (left) {
                this.player.setAccelerationX(-velocity);
                this.player.anims.play('left', true);
                if (!onTheGround) {
                    this.player.body.setDragX(0);
                    this.player.setAccelerationX(-this.airAcceleration);
                }
            } else if (right) {
                this.player.setAccelerationX(velocity);
                this.player.anims.play('right', true);
                if (!onTheGround) {
                    this.player.body.setDragX(0);
                    this.player.setAccelerationX(this.airAcceleration);
                }
            } else {
                this.player.setAccelerationX(0);
                this.player.body.setDragX(0.6);
                this.player.anims.play('turn', true);
                if (!onTheGround) {
                    this.player.body.setDragX(0.95);
                }
            }
            
            if (down) {
                this.player.anims.play('turnup', true);
            }

            // emit player movement
            var x = this.player.x;
            var y = this.player.y;
            if (this.player.oldPosition && (x !== this.player.oldPosition.x || y !== this.player.oldPosition.y)) {
                this.socket.emit('playerMovement', { x: this.player.x, y: this.player.y });
            }
            
            // save old position data
            this.player.oldPosition = {
                x: this.player.x,
                y: this.player.y,
            };
        }
    }

    addPlayer(self, playerInfo) {
        self.player = self.physics.add.sprite(playerInfo.x, playerInfo.y, 'dude').setOrigin(0.5, 0.5);
        self.player.setCollideWorldBounds(true);
        self.player.setMaxVelocity(this.maxSpeed);
        self.player.body.useDamping = true;
        self.physics.add.overlap(self.player, self.deathZone, function () {
            self.player.setPosition(50, 600);
        }, null, self);
        self.physics.add.collider(self.player, self.platforms);
    }

    addOtherPlayers(self, playerInfo) {
        const otherPlayer = self.add.sprite(playerInfo.x, playerInfo.y, 'dude').setOrigin(0.5, 0.5);
        otherPlayer.playerId = playerInfo.playerId;
        self.otherPlayers.add(otherPlayer);
    }

    createAnimations() {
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
    }
}

export default JumperScene;