class StartScene extends Phaser.Scene {
    constructor() {
        super('startScene');
    }

    preload() {
        this.load.image('baap', './assets/baap.png');
        this.load.image('teamblue', './assets/teamblue.png');
        this.load.image('teamred', './assets/teamred.png');
        this.load.image('teamgreen', './assets/teamgreen.png');
        this.load.image('teampurple', './assets/teampurple.png');
    }

    create() {
        console.log('start scene reached');
        this.add.image(512, 300, 'baap');
        const blueLogo = this.add.image(400, 350, 'teamblue');
        const redLogo = this.add.image(600, 350, 'teamred');
        const greenLogo = this.add.image(400, 450, 'teamgreen');
        const purpleLogo = this.add.image(600, 450, 'teampurple');

        blueLogo.setInteractive().setTint(0x7777ff);
        redLogo.setInteractive().setTint(0xff5555);
        greenLogo.setInteractive().setTint(0x55ff55);
        purpleLogo.setInteractive().setTint(0xff55ff);

        // blueLogo.on('pointerdown', () => {
        //     this.scene.start('gameScene');
        // });
        // redLogo.on('pointerdown', () => {
        //     this.scene.start('gameScene');
        // });
        // greenLogo.on('pointerdown', () => {
        //     this.scene.start('gameScene');
        // });
        // purpleLogo.on('pointerdown', () => {
        //     this.scene.start('gameScene');
        // });
    }
}

export default StartScene;