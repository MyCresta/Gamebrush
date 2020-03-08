import Bullet from './Bullet.js';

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

export default Bullets;