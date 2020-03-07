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

let platforms;
let cursors;
let camera;

const game = new Phaser.Game(config);

function preload() {
    this.load.image('sky', 'assets/sky.png');
    this.load.image('ground', 'assets/platform.png');
    // this.load.image('poop', 'assets/poop.png');
    // this.load.image('virus', 'assets/virus.png');
    this.load.image('cann', 'assets/cann.png');
    this.load.spritesheet('dude', 'assets/dude.png', { frameWidth: 32, frameHeight: 48 });
    this.load.spritesheet('dude2', 'assets/dude.png', { frameWidth: 32, frameHeight: 48 });
}

function create() {
    //  A simple background for our game
    this.add.image(800, 800, 'sky');

    //  The platforms group contains the ground and the 2 ledges we can jump on
    platforms = this.physics.add.staticGroup();

    //  Now let's create some ledges
    platforms.create(600, 400, 'ground');
    platforms.create(500, 900, 'ground');
    platforms.create(750, 220, 'ground');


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
        key: 'right',
        frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
        frameRate: 10,
        repeat: -1
    });

    //  Input Events
    cursors = this.input.keyboard.createCursorKeys();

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

    this.blueScoreText = this.add.text(16, 16, '', { fontSize: '32px', fill: '#3333FF' });
    this.redScoreText = this.add.text(800, 16, '', { fontSize: '32px', fill: '#CC0033' });
    this.blueScoreText.setScrollFactor(0);
    this.redScoreText.setScrollFactor(0);

    this.socket.on('scoreUpdate', function (scores) {
        self.blueScoreText.setText('Blue: ' + scores.blue);
        self.redScoreText.setText('Red: ' + scores.red);
    });

    this.socket.on('starLocation', function (starLocation) {
        if (self.star) self.star.destroy();
        self.star = self.physics.add.image(starLocation.x, starLocation.y, 'cann');
        self.physics.add.overlap(self.ship, self.star, function () {
            this.socket.emit('starCollected');
        }, null, self);
    });

    // Camera stuff
    camera = this.cameras.main;
}

function update() {
    if (this.ship) {
        if (cursors.left.isDown) {
            this.ship.setVelocityX(-400);
            this.ship.anims.play('left', true);
        } else if (cursors.right.isDown) {
            this.ship.setVelocityX(400);
            this.ship.anims.play('right', true);
        } else {
            this.ship.setVelocityX(0);
            this.ship.anims.play('turn', true);
        }
        if (cursors.up.isDown) {
            this.ship.setVelocityY(-400);
        } 
        else if (cursors.down.isDown) {
            this.ship.setVelocityY(400);
        }
        else {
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
    if (playerInfo.team === 'blue') {
        self.ship.setTint(0xaaaaff);
    } else {
        self.ship.setTint(0xcc0033);
    }
    self.ship.setCollideWorldBounds(true);
    self.physics.add.collider(self.ship, platforms);
    camera.startFollow(self.ship);
}

function addOtherPlayers(self, playerInfo) {
    const otherPlayer = self.add.sprite(playerInfo.x, playerInfo.y, 'dude2').setOrigin(0.5, 0.5);
    if (playerInfo.team === 'blue') {
        otherPlayer.setTint(0xaaaaff);
    } else {
        otherPlayer.setTint(0xcc0033);
    }
    otherPlayer.playerId = playerInfo.playerId;
    self.otherPlayers.add(otherPlayer);
}

// function collectStar(player, star) {
//     star.disableBody(true, true);

//     //  Add and update the score
//     score += 10;
//     scoreText.setText('Score: ' + score);

//     if (stars.countActive(true) === 0) {
//         //  A new batch of stars to collect
//         stars.children.iterate(child => {
//             child.enableBody(true, child.x, 0, true, true);
//         });

//         let x = (player.x < 400) ? Phaser.Math.Between(400, 800) : Phaser.Math.Between(0, 400);
//         let bomb = bombs.create(x, 16, 'virus');
//         bomb.setBounce(1);
//         bomb.setCollideWorldBounds(true);
//         bomb.setVelocity(Phaser.Math.Between(-200, 200), 20);
//         bomb.allowGravity = false;
//     }
// }

// function collectCann(player, cann) {
//     cann.disableBody(true, true);

//     score += 1000000;
//     scoreText.setText('Score: ' + score);

//     gratz.setText('Congratulations!!');
//     setTimeout(() => {
//         gratz.setText('knoob');
//         setTimeout(() => {
//             gratz.setText('');
//         }, 2500);
//     }, 2500);

//     bombs.children.iterate(bomb => {
//         bomb.enableBody(true, bomb.x, bomb.y, true, true);
//         bomb.setBounce(1);
//         bomb.setCollideWorldBounds(true);
//         bomb.setVelocity(Phaser.Math.Between(-600, 600), 500);
//         bomb.allowGravity = false;
//     });
// }

// function hitBomb() {
//     this.physics.pause();
//     player.setTint(0xff0000);
//     player.anims.play('turn');
//     gameOver = true;
// }

//  Some stars to collect, 12 in total, evenly spaced 70 pixels apart along the x axis
// stars = this.physics.add.group({
//     key: 'poop',
//     repeat: 11,
//     setXY: { x: 12, y: 0, stepX: 70 }
// });

// stars.children.iterate(child => {
//     //  Give each star a slightly different bounce
//     child.setBounceY(Phaser.Math.FloatBetween(0.2, 0.4));
// });

// // The mega hidden marihoana leaf
// cann = this.physics.add.group({
//     key: 'cann',
//     setXY: { x: 1980, y: 1980 }
// });

// // Watch out for dem bombs
// bombs = this.physics.add.group({
//     key: 'virus',
//     repeat: 50,
//     setXY: { x: -1000, y: -1000, stepX: 80, stepY: 50 }
// });

// // Disable them until the happening
// bombs.children.iterate(bomb => {
//     bomb.disableBody(true, true);
// });

//  The score
// scoreText = this.add.text(16, 16, 'Score: 0', { fontSize: '24px', fill: '#FFF' });
// scoreText.setScrollFactor(0);

// Gratz for finding the marihoana
// gratz = this.add.text(260, 150, '', { fontSize: '36px', fill: '#FFF' });
// gratz.setScrollFactor(0);

//  Collide the player and the bombs with the platforms
// this.physics.add.collider(this.ship, platforms);
// this.physics.add.collider(bombs, platforms);

//  Checks to see if the player overlaps with any of the stars, if he does call the collectStar function
// this.physics.add.overlap(player, stars, collectStar, null, this);
// this.physics.add.overlap(player, cann, collectCann, null, this);
// this.physics.add.collider(player, bombs, hitBomb, null, this);