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

let player;
let stars;
let bombs;
let platforms;
let cann;
let cursors;
let score = 0;
let gameOver = false;
let scoreText;
let gratz;

const game = new Phaser.Game(config);

function preload() {
    this.load.image('sky', 'assets/space.png');
    this.load.image('ground', 'assets/platform.png');
    this.load.image('poop', 'assets/poop.png');
    this.load.image('virus', 'assets/virus.png');
    this.load.image('cann', 'assets/cann.png');
    this.load.spritesheet('dude', 'assets/dude.png', { frameWidth: 32, frameHeight: 48 });
}

function create() {
    //  A simple background for our game
    this.add.image(0, 0, 'sky');

    //  The platforms group contains the ground and the 2 ledges we can jump on
    platforms = this.physics.add.staticGroup();

    //  Here we create the ground.
    //  Scale it to fit the width of the game (the original sprite is 400x32 in size)
    platforms.create(400, 568, 'ground').setScale(2).refreshBody();

    //  Now let's create some ledges
    platforms.create(600, 400, 'ground');
    platforms.create(50, 250, 'ground');
    platforms.create(750, 220, 'ground');

    // The player and its settings
    player = this.physics.add.sprite(100, 450, 'dude');

    //  Player physics properties. Give the little guy a slight bounce.
    player.setBounce(0.2);
    this.physics.world.bounds.width = 4000;
    this.physics.world.bounds.height = 4000;
    this.physics.world.bounds.centerY = 0;
    this.physics.world.bounds.centerX = 0;
    player.setCollideWorldBounds(true);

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

    //  Some stars to collect, 12 in total, evenly spaced 70 pixels apart along the x axis
    stars = this.physics.add.group({
        key: 'poop',
        repeat: 11,
        setXY: { x: 12, y: 0, stepX: 70 }
    });

    stars.children.iterate(child => {
        //  Give each star a slightly different bounce
        child.setBounceY(Phaser.Math.FloatBetween(0.2, 0.4));
    });

    // The mega hidden marihoana leaf
    cann = this.physics.add.group({
        key: 'cann',
        setXY: { x: 1980, y: 1980 }
    });

    // Watch out for dem bombs
    bombs = this.physics.add.group({
        key: 'virus',
        repeat: 50,
        setXY: { x: -1000, y: -1000, stepX: 80, stepY: 50 }
    });

    // Disable them until the happening
    bombs.children.iterate(bomb => {
        bomb.disableBody(true, true);
    });

    //  The score
    scoreText = this.add.text(16, 16, 'Score: 0', { fontSize: '24px', fill: '#FFF' });
    scoreText.setScrollFactor(0);

    // Gratz for finding the marihoana
    gratz = this.add.text(260, 150, '', { fontSize: '36px', fill: '#FFF' });
    gratz.setScrollFactor(0);

    //  Collide the player and the bombs with the platforms
    this.physics.add.collider(player, platforms);
    this.physics.add.collider(bombs, platforms);

    //  Checks to see if the player overlaps with any of the stars, if he does call the collectStar function
    this.physics.add.overlap(player, stars, collectStar, null, this);
    this.physics.add.overlap(player, cann, collectCann, null, this);
    this.physics.add.collider(player, bombs, hitBomb, null, this);

    let camera = this.cameras.main;
    camera.startFollow(player);
}

function update() {
    if (gameOver) {
        return;
    }
    if (cursors.left.isDown) {
        player.setVelocityX(-400);
        player.anims.play('left', true);
    }
    else if (cursors.right.isDown) {
        player.setVelocityX(400);
        player.anims.play('right', true);
    }
    else {
        player.setVelocityX(0);
        player.anims.play('turn');
    }

    if (cursors.up.isDown) {
        player.setVelocityY(-400);
    } 
    else if (cursors.down.isDown) {
        player.setVelocityY(400);
    }
    else {
        player.setVelocityY(0);
    }
    if (cursors.space.isDown) {
        this.scene.restart();
    }
}

function collectStar(player, star) {
    star.disableBody(true, true);

    //  Add and update the score
    score += 10;
    scoreText.setText('Score: ' + score);

    if (stars.countActive(true) === 0) {
        //  A new batch of stars to collect
        stars.children.iterate(child => {
            child.enableBody(true, child.x, 0, true, true);
        });

        let x = (player.x < 400) ? Phaser.Math.Between(400, 800) : Phaser.Math.Between(0, 400);
        let bomb = bombs.create(x, 16, 'virus');
        bomb.setBounce(1);
        bomb.setCollideWorldBounds(true);
        bomb.setVelocity(Phaser.Math.Between(-200, 200), 20);
        bomb.allowGravity = false;

    }
}

function collectCann(player, cann) {
    cann.disableBody(true, true);

    score += 1000000;
    scoreText.setText('Score: ' + score);

    gratz.setText('Congratulations!!');
    setTimeout(() => {
        gratz.setText('knoob');
        setTimeout(() => {
            gratz.setText('');
        }, 2500);
    }, 2500);

    bombs.children.iterate(bomb => {
        bomb.enableBody(true, bomb.x, bomb.y, true, true);
        bomb.setBounce(1);
        bomb.setCollideWorldBounds(true);
        bomb.setVelocity(Phaser.Math.Between(-600, 600), 500);
        bomb.allowGravity = false;
    });
}

function hitBomb() {
    this.physics.pause();
    player.setTint(0xff0000);
    player.anims.play('turn');
    gameOver = true;
}