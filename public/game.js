class Bullet extends Phaser.Physics.Arcade.Sprite {
    constructor (scene, x, y) {
        super(scene, x, y, 'bullet');
    }

    fire(x, y, angle) {
        this.body.reset(x, y);
        this.setActive(true);
        this.setVisible(true);
        this.scene.physics.velocityFromRotation(angle, 600, this.body.velocity);
    }

    preUpdate(time, delta) {
        super.preUpdate(time, delta);
        if (this.y <= -32 || this.y >= 1632 || this.x <= -32 || this.x >= 1632) {
            this.setActive(false);
            this.setVisible(false);
        }
    }
}

class Bullets extends Phaser.Physics.Arcade.Group {
    constructor (scene) {
        super(scene.physics.world, scene);

        this.createMultiple({
            frameQuantity: 5000,
            key: 'bullet',
            active: false,
            visible: false,
            classType: Bullet
        });
    }

    fireBullet(x, y, angle) {
        let bullet = this.getFirstDead(false);
        if (bullet) {
            bullet.fire(x, y, angle);
        }
        return bullet;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 1024,
    height: 800,
    physics: {
        default: 'arcade',
        arcade: {
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const colorConstants = {
    blue: '#7777ff',
    red: '#ff5555',
    green: '#55ff55',
    purple: '#ff55ff',
    black: '#000000'
};

let angle;
let cursors;
let camera;
let wasd;
let left, right, up, down, space;

const playerVelocity = 400;
const superVelocity = 1000;

const game = new Phaser.Game(config);

function preload() {
    this.load.image('sky', 'assets/sky.png');
    this.load.image('bullet', 'assets/virus.png');
    this.load.image('cann', 'assets/cann.png');
    this.load.spritesheet('dude', 'assets/dude.png', { frameWidth: 32, frameHeight: 34 });
    this.load.spritesheet('dude2', 'assets/dude.png', { frameWidth: 32, frameHeight: 34 });
    this.load.spritesheet('smog', 'assets/smog.png', { frameWidth: 32, frameHeight: 16 });
}

function create() {
    this.add.image(800, 800, 'sky');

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
    cursors = this.input.keyboard.createCursorKeys();
    wasd = this.input.keyboard.addKeys({up: 'W',down: 'S',left: 'A',right: 'D'})

    // Socket stuff
    var self = this;
    this.socket = io();
    this.otherPlayers = this.physics.add.group();
    this.socket.on('currentPlayers', function (players) {
        Object.keys(players).forEach(function (id) {
            if (players[id].playerId === self.socket.id) {
                addPlayer(self, players[id]);
            } else {
                addOtherPlayers(self, players[id]);
            }
        });
    });
    this.socket.on('newPlayer', function (playerInfo) {
        addOtherPlayers(self, playerInfo);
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
        let collider = self.physics.add.overlap(self.ship, bull, collideFn, null, self);
        let otherP = self.otherPlayers.getChildren();
        let filteredOP = otherP.filter(p => p.playerId !== bullet.playerId);

        self.physics.add.overlap(filteredOP, bull, function () {
            bull.setActive(false);
            bull.setVisible(false);
        }, null, self);

        function collideFn() {
            bull.setActive(false);
            bull.setVisible(false);
            console.log('you got hit');
            collider.active = false;
        }
    });

    this.blueScoreText = this.add.text(16, 16, '', { fontSize: '24px', fill: colorConstants.blue });
    this.redScoreText = this.add.text(16, 48, '', { fontSize: '24px', fill: colorConstants.red });
    this.greenScoreText = this.add.text(16, 80, '', { fontSize: '24px', fill: colorConstants.green });
    this.purpleScoreText = this.add.text(16, 112, '', { fontSize: '24px', fill: colorConstants.purple });
    
    setTextStuff(this.blueScoreText);
    setTextStuff(this.redScoreText);
    setTextStuff(this.greenScoreText);
    setTextStuff(this.purpleScoreText);

    function setTextStuff(text) {
        text.setScrollFactor(0);
        text.style.font = 'Arial Black';
        text.style.fontWeight = 'bold';
        text.style.stroke = colorConstants.black;
        text.style.strokeThickness = 4;
    }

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
            showCollectAnimation(self, starLocation);
        }, null, self);
    });

    // Camera stuff
    camera = this.cameras.main;

    this.bullets = new Bullets(this);
    this.input.on('pointermove', function (pointer) {
        if (this.ship) {
            pointer.x = pointer.worldX;
            pointer.y = pointer.worldY;
            angle = Phaser.Math.Angle.BetweenPoints(this.ship, pointer);
        }
    }, this);
    this.input.on('pointerdown', (pointer) => {
        let bull = self.bullets.fireBullet(self.ship.x, self.ship.y, angle);
        this.socket.emit('fireBullet', { x: self.ship.x, y: self.ship.y, angle });
        let otherTeamPlayers = self.otherPlayers.getChildren().filter(player => player.team !== self.ship.team);
        let collider = self.physics.add.overlap(otherTeamPlayers, bull, collideFn, null, self);

        function collideFn() {
            this.socket.emit('playerHit');
            bull.setActive(false);
            bull.setVisible(false);
            collider.active = false;
        }
    });
}

function update() {
    if (this.ship) {
        left = cursors.left.isDown || wasd.left.isDown;
        right = cursors.right.isDown || wasd.right.isDown;
        up = cursors.up.isDown || wasd.up.isDown;
        down = cursors.down.isDown || wasd.down.isDown;
        space = cursors.space.isDown;

        let velocity = space ? superVelocity : playerVelocity;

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

function addPlayer(self, playerInfo) {
    self.ship = self.physics.add.sprite(playerInfo.x, playerInfo.y, 'dude').setOrigin(0.5, 0.5);
    switch (playerInfo.team) {
        case 0:
            self.ship.setTint(0x7777ff);
            break;
        case 1:
            self.ship.setTint(0xff5555);
            break;
        case 2:
            self.ship.setTint(0x55ff55);
            break;
        case 3:
            self.ship.setTint(0xff55ff);
            break;
    }
    self.ship.team = playerInfo.team;
    self.ship.setCollideWorldBounds(true);
    camera.startFollow(self.ship);
}

function addOtherPlayers(self, playerInfo) {
    const otherPlayer = self.add.sprite(playerInfo.x, playerInfo.y, 'dude2').setOrigin(0.5, 0.5);
    switch (playerInfo.team) {
        case 0:
            otherPlayer.setTint(0x7777ff);
            break;
        case 1:
            otherPlayer.setTint(0xff5555);
            break;
        case 2:
            otherPlayer.setTint(0x55ff55);
            break;
        case 3:
            otherPlayer.setTint(0xff55ff);
            break;
    }
    otherPlayer.team = playerInfo.team;
    otherPlayer.playerId = playerInfo.playerId;
    self.otherPlayers.add(otherPlayer);
}

function showCollectAnimation(self, location) {
    let smog = self.physics.add.sprite(location.x, location.y, 'smog');
    smog.anims.play('smog', true);
    setTimeout(() => {
        smog.disableBody(true, true);
    }, 1000);
}