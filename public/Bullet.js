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

export default Bullet;