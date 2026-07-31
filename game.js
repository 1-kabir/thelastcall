
class TitleScene extends Phaser.Scene {
    constructor() {
        super('TitleScene');
    }

    preload() {
        if (!this.textures.exists('player')) this.load.image('player', 'assets/player.png');
        if (!this.textures.exists('bad1')) this.load.image('bad1', 'assets/bad1.png');
        if (!this.textures.exists('bad2')) this.load.image('bad2', 'assets/bad2.png');
        if (!this.textures.exists('regen')) this.load.image('regen', 'assets/regen.png');
        if (!this.textures.exists('tiles')) this.load.image('tiles', 'tileset_extruded.png');
        if (!this.cache.audio.exists('heartbeat')) this.load.audio('heartbeat', 'assets/heartbeat.mp3');
        if (!this.textures.exists('icon1')) this.load.image('icon1', 'assets/1.png');
        if (!this.textures.exists('icon2')) this.load.image('icon2', 'assets/2.png');
        if (!this.textures.exists('icon3')) this.load.image('icon3', 'assets/3.png');

        const ALL_LEVELS = ['level1', 'level2', 'level3', 'level4'];
        for (const key of ALL_LEVELS) {
            if (!this.cache.tilemap.exists(key)) {
                this.load.tilemapTiledJSON(key, `levels/${key}.json`);
            }
        }
    }

    create() {
        this.cameras.main.fadeIn(500, 0, 0, 0);
        if (this.scene.isActive('UIScene')) {
            this.scene.stop('UIScene');
        }

        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        const title = this.add.text(width / 2, height / 2 - 100, 'THE LAST CALL', {
            fontFamily: '"Rubik Storm"',
            fontSize: '80px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const buttonStyle = {
            fontFamily: '"Rethink Sans"',
            fontSize: '32px',
            color: '#ffffff',
            backgroundColor: '#1a1a1a',
            padding: { x: 40, y: 15 }
        };

        const newButton = this.add.text(width / 2, height / 2 + 50, 'NEW', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        const hasSave = localStorage.getItem('thelastcall_level');
        const resumeButton = this.add.text(width / 2, height / 2 + 140, 'RESUME', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        if (!hasSave) {
            resumeButton.setAlpha(0.3);
            resumeButton.disableInteractive();
        }

        newButton.on('pointerdown', () => {
            localStorage.removeItem('thelastcall_level');
            this.scene.start('MainScene', { level: 'level1' });
        });

        resumeButton.on('pointerdown', () => {
            const savedLevel = localStorage.getItem('thelastcall_level') || 'level1';
            this.scene.start('MainScene', { level: savedLevel });
        });

        [newButton, resumeButton].forEach(btn => {
            if (btn.input && btn.input.enabled) {
                btn.on('pointerover', () => btn.setBackgroundColor('#333333'));
                btn.on('pointerout', () => btn.setBackgroundColor('#1a1a1a'));
            }
        });
    }
}


class MainScene extends Phaser.Scene {
    constructor() {
        super('MainScene');
    }

    init(data) {
        this.levelKey = data.level || 'level1';
        this.isTransitioning = false;
        localStorage.setItem('thelastcall_level', this.levelKey);
        this.levelTimer = 0;
    }

    preload() {
        if (!this.textures.exists('player')) {
            this.load.image('player', 'assets/player.png');
        }
        if (!this.textures.exists('bad1')) {
            this.load.image('bad1', 'assets/bad1.png');
        }
        if (!this.textures.exists('bad2')) {
            this.load.image('bad2', 'assets/bad2.png');
        }
        if (!this.textures.exists('regen')) {
            this.load.image('regen', 'assets/regen.png');
        }
        if (!this.textures.exists('tiles')) {
            this.load.image('tiles', 'tileset_extruded.png');
        }
        if (!this.cache.audio.exists('heartbeat')) {
            this.load.audio('heartbeat', 'assets/heartbeat.mp3');
        }

        const ALL_LEVELS = ['level1', 'level2', 'level3', 'level4'];
        for (const key of ALL_LEVELS) {
            if (!this.cache.tilemap.exists(key)) {
                this.load.tilemapTiledJSON(key, `levels/${key}.json`);
            }
        }
    }

    generateDarknessTexture() {
        if (this.textures.exists('darkness') && this.textures.exists('darkness_flicker')) return;

        const size = 2000;
        const createTexture = (name, radius, hasDimRing) => {
            if (this.textures.exists(name)) return;

            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');

            ctx.fillStyle = 'rgb(0, 0, 0)';
            ctx.fillRect(0, 0, size, size);

            ctx.globalCompositeOperation = 'destination-out';

            const gradient = ctx.createRadialGradient(
                size / 2, size / 2, 0,
                size / 2, size / 2, hasDimRing ? radius * 2 : radius
            );

            if (hasDimRing) {
                gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
                gradient.addColorStop(0.3, 'rgba(255, 255, 255, 1)');
                gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)');
                gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            } else {
                gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
                gradient.addColorStop(0.4, 'rgba(255, 255, 255, 1)');
                gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            }

            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, size, size);

            this.textures.addCanvas(name, canvas);
        };

        createTexture('darkness', size / 10, false);
        createTexture('darkness_flicker', size / 10, true);
    }

    create() {
        this.isTransitioning = false;
        this.cameras.main.fadeIn(1000, 0, 0, 0);
        if (!this.scene.isActive('UIScene')) {
            this.scene.launch('UIScene');
        }
        this.generateDarknessTexture();

        const map = this.make.tilemap({ key: this.levelKey });
        if (!map) {
            console.error(`Failed to create tilemap for key: ${this.levelKey}`);
            return;
        }
        const tileset = map.addTilesetImage('tileset', 'tiles', 16, 16, 1, 2);
        if (!tileset) {
            console.error(`Failed to load tileset 'tileset' for map: ${this.levelKey}`);
            return;
        }

        const groundLayer = map.createLayer('Ground', tileset, 0, 0);
        const backWallsLayer = map.createLayer('Back Walls', tileset, 0, 0);
        if (backWallsLayer) backWallsLayer.setDepth(1);

        const customColliders = this.physics.add.staticGroup();
        if (backWallsLayer) {
            const collisionTiles = backWallsLayer.filterTiles(tile => tile.properties && tile.properties.collides);
            if (collisionTiles) {
                collisionTiles.forEach(tile => {
                    const rect = this.add.rectangle(
                        tile.pixelX + tile.width / 2,
                        tile.pixelY + tile.height - 2,
                        tile.width,
                        4,
                        0x000000,
                        0
                    );
                    customColliders.add(rect);
                });
            }
        }

        const spawnPoint = map.findObject("Positions", obj => obj.name && obj.name.trim() === "PlayerSpawn");
        const startX = spawnPoint ? spawnPoint.x : 400;
        const startY = spawnPoint ? spawnPoint.y : 300;

        if (!spawnPoint) {
            console.warn(`PlayerSpawn not found in level: ${this.levelKey}. Using default position.`);
        }

        this.player = this.physics.add.sprite(startX, startY, 'player');
        this.player.setPushable(false);
        this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.player.setCollideWorldBounds(true);
        this.player.setScale(1.25);
        this.player.setDepth(15);

        const hitWidth = this.player.width - 6;
        const hitHeight = 8;
        this.player.body.setSize(hitWidth, hitHeight);
        this.player.body.setOffset(3, this.player.height - hitHeight);

        this.physics.add.collider(this.player, customColliders);

        const frontWallsLayer = map.createLayer('Front Walls', tileset, 0, 0);
        if (frontWallsLayer) {
            frontWallsLayer.setDepth(10);
            frontWallsLayer.setCollisionByProperty({ collides: true });
            this.physics.add.collider(this.player, frontWallsLayer);
        }

        this.enemies = this.physics.add.group();
        const currentNum = parseInt(this.levelKey.replace('level', '')) || 1;
        const maxEnemies = 8 + ((currentNum - 1) * 2);

        const validSpawnTiles = [];
        const cw = this.cameras.main.width / 3;
        const ch = this.cameras.main.height / 3;
        const camRect = new Phaser.Geom.Rectangle(startX - cw / 2, startY - ch / 2, cw, ch);

        const exitObjFind = map.findObject("Positions", obj => obj.name && obj.name.trim() === "PlayerExit");

        groundLayer.forEachTile(tile => {
            if (!tile || tile.index < 0) return;
            if (tile.properties && tile.properties.collides) return;

            let validNeighbors = true;
            for (let dx = -1; dx <= 1; dx++) {
                for (let dy = -1; dy <= 1; dy++) {
                    if (dx === 0 && dy === 0) continue;
                    const neighbor = groundLayer.getTileAt(tile.x + dx, tile.y + dy);
                    if (!neighbor || neighbor.index < 0 || (neighbor.properties && neighbor.properties.collides)) {
                        validNeighbors = false;
                        break;
                    }
                }
                if (!validNeighbors) break;
            }
            if (!validNeighbors) return;

            const px = tile.pixelX + tile.width / 2;
            const py = tile.pixelY + tile.height / 2;

            if (spawnPoint) {
                if (Phaser.Math.Distance.Between(px, py, spawnPoint.x, spawnPoint.y) < 5 * 16) return;
            }

            if (exitObjFind) {
                const ex = exitObjFind.x + (exitObjFind.width || 16) / 2;
                const ey = exitObjFind.y + (exitObjFind.height || 16) / 2;
                if (Phaser.Math.Distance.Between(px, py, ex, ey) < 2 * 16) return;
            }

            if (camRect.contains(px, py)) return;

            validSpawnTiles.push({ x: px, y: py });
        });

        Phaser.Utils.Array.Shuffle(validSpawnTiles);

        const numToSpawn = Math.min(maxEnemies, validSpawnTiles.length);
        for (let i = 0; i < numToSpawn; i++) {
            const isBad2 = (i === 0) || (Math.random() < 0.10);
            const type = isBad2 ? 'bad2' : 'bad1';
            const pos = validSpawnTiles[i];
            const enemy = this.enemies.create(pos.x, pos.y, type);
            enemy.type = type;
            enemy.state = 'idle';
            enemy.alertTime = 0;
            enemy.targetX = 0;
            enemy.targetY = 0;
            enemy.killProgress = 0;

            enemy.body.setSize(14, 4);
            enemy.body.setOffset((enemy.width - 14) / 2, enemy.height - 4);
            enemy.setMass(20);
            enemy.body.setImmovable(false);
        }

        this.physics.add.collider(this.enemies, customColliders);
        this.physics.add.collider(this.enemies, frontWallsLayer);
        this.player.isPushing = false;
        this.physics.add.collider(this.enemies, this.player, null, (player, enemy) => {
            player.isPushing = true;
            return true;
        });

        this.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
        this.cameras.main.startFollow(this.player, false);

        const updateCameraZoom = () => {
            const baseZoom = 3;
            const designW = 800;
            const designH = 600;
            const scaleX = this.cameras.main.width / designW;
            const scaleY = this.cameras.main.height / designH;
            this.cameras.main.setZoom(baseZoom * Math.min(scaleX, scaleY));
        };
        updateCameraZoom();
        this.scale.on('resize', (gameSize) => {
            this.cameras.main.setSize(gameSize.width, gameSize.height);
            updateCameraZoom();
            this.cameras.main.startFollow(this.player, false);
        });

        const exitObj = map.findObject("Positions", obj => obj.name && obj.name.trim() === "PlayerExit");
        if (exitObj) {
            const width = exitObj.width || 16;
            const height = exitObj.height || 16;
            this.exitPoint = { x: exitObj.x + width / 2, y: exitObj.y + height / 2 };
            const exitZone = this.add.zone(this.exitPoint.x, this.exitPoint.y, width, height);
            this.physics.add.existing(exitZone, true);

            this.physics.add.overlap(this.player, exitZone, () => {
                if (this.isTransitioning) return;
                this.isTransitioning = true;

                this.cameras.main.fadeOut(1000, 0, 0, 0);
                this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                    const currentNum = parseInt(this.levelKey.replace('level', '')) || 1;
                    if (currentNum === 4) {
                        localStorage.removeItem('thelastcall_level');
                        this.scene.start('EndScene');
                    } else {
                        const nextNum = currentNum + 1;
                        const nextLevel = `level${nextNum}`;
                        localStorage.setItem('thelastcall_level', nextLevel);
                        this.scene.start('MainScene', { level: nextLevel });
                    }
                });
            });
        }

        this.darknessTextureSize = 2000;

        this.flickerSprite = this.add.image(this.player.x, this.player.y, 'darkness_flicker');
        this.flickerSprite.setDepth(49);

        this.darknessSprite = this.add.image(this.player.x, this.player.y, 'darkness');
        this.darknessSprite.setDepth(50);

        this.textures.get('darkness').setFilter(Phaser.Textures.FilterMode.LINEAR);
        this.textures.get('darkness_flicker').setFilter(Phaser.Textures.FilterMode.LINEAR);

        this.darknessSprite.setOrigin(0.5, 0.5);
        this.flickerSprite.setOrigin(0.5, 0.5);

        this.keys = this.input.keyboard.addKeys('W,A,S,D');
        this.powerKeys = this.input.keyboard.addKeys('ONE,TWO,THREE');

        this.scheduleNextFlicker();

        this.hasMoved = false;

        this.powerups = {
            1: { cost: 10, cooldownDuration: 15000, activeDuration: 5000, nextTime: 0, deactivateTime: 0, active: false },
            2: { cost: 20, cooldownDuration: 40000, activeDuration: 7000, nextTime: 0, deactivateTime: 0, active: false },
            3: { cost: 30, cooldownDuration: 80000, activeDuration: 15000, nextTime: 0, deactivateTime: 0, active: false }
        };

        this.energy = 75;
        this.maxEnergy = 100;

        this.pollution = 0;
        this.maxPollution = 100;
        this.pollutionDecayRate = 2;

        this.baseLightRadius = 0.04;
        this.currentLightRadius = 0.04;
        this.lightDecaySpeed = 0.6;

        this.lastSoundTime = 0;
        this.lastSoundX = 0;
        this.lastSoundY = 0;
        this.lastSoundType = 'none';

        this.nextFootstepTime = 0;
        this.nextHeartbeatTime = 0;
        this.nextLeechTime = 0;
        this.drainingEnemiesCount = 0;

        this.audioCtx = null;
        this.noiseBuffer = null;
        this.ambientGain = null;
        this.audioInitialized = false;
        this.audioAttempted = false;

        this.regenPoints = this.physics.add.staticGroup();
        const currentLevelNum = parseInt(this.levelKey.replace('level', '')) || 1;
        let stationSpawned = 0;
        const maxStations = currentLevelNum + 1;
        for (let i = numToSpawn; i < validSpawnTiles.length && stationSpawned < maxStations; i++) {
            const pos = validSpawnTiles[i];
            const station = this.regenPoints.create(pos.x, pos.y, 'regen');
            station.body.setSize(6, 3);
            station.body.setOffset((station.width - 6) / 2, station.height - 3);
            station.cooldownEnd = 0;
            stationSpawned++;
        }

        this.powerupUI = {};
        this.compassData = { active: false };

        window.removeDarkness = (enabled = true) => {
            window.__devDarknessRemoved = enabled;
            if (this.darknessSprite) this.darknessSprite.setVisible(!enabled);
            if (this.flickerSprite) this.flickerSprite.setVisible(!enabled);
        };

        window.skipLevel = () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;

            this.cameras.main.fadeOut(1000, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                const currentNum = parseInt(this.levelKey.replace('level', '')) || 1;
                if (currentNum === 4) {
                    localStorage.removeItem('thelastcall_level');
                    this.scene.start('EndScene');
                } else {
                    const nextNum = currentNum + 1;
                    const nextLevel = `level${nextNum}`;
                    localStorage.setItem('thelastcall_level', nextLevel);
                    this.scene.start('MainScene', { level: nextLevel });
                }
            });
        };

        if (window.__devDarknessRemoved) {
            this.darknessSprite.setVisible(false);
            this.flickerSprite.setVisible(false);
        }

        console.log("Debug: window.removeDarkness(bool), window.skipLevel()");

        this.events.once('shutdown', () => {
            if (this.audioCtx) {
                try { this.audioCtx.close(); } catch(e){}
                this.audioCtx = null;
                this.audioInitialized = false;
            }
        });
    }

    initAudio() {
        if (this.audioInitialized || this.audioAttempted) return;
        this.audioAttempted = true;
        try {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (this.audioCtx.state === 'suspended') {
                const resumeAudio = () => {
                    if (this.audioCtx && this.audioCtx.state === 'suspended') {
                        this.audioCtx.resume();
                    }
                    window.removeEventListener('keydown', resumeAudio);
                    window.removeEventListener('pointerdown', resumeAudio);
                };
                window.addEventListener('keydown', resumeAudio);
                window.addEventListener('pointerdown', resumeAudio);
            }
            this.noiseBuffer = this.createNoiseBuffer();
            this.playAmbientDrone();
            this.audioInitialized = true;
        } catch (e) {
            console.warn('Web Audio API not available:', e);
        }
    }

    createNoiseBuffer() {
        const size = this.audioCtx.sampleRate * 2;
        const buffer = this.audioCtx.createBuffer(1, size, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < size; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    }

    pulseLight(amount) {
        this.currentLightRadius = Math.min(this.currentLightRadius + amount, 2.0);
    }

    emitSound(type, volume, hearingRange) {
        this.lastSoundTime = this.time.now;
        this.lastSoundX = this.player.x;
        this.lastSoundY = this.player.y;
        this.lastSoundType = type;

        this.pulseLight(volume);

        this.enemies.getChildren().forEach(enemy => {
            if (enemy.state === 'idle') {
                const dist = Phaser.Math.Distance.Between(
                    this.player.x, this.player.y, enemy.x, enemy.y
                );
                if (dist <= hearingRange) {
                    enemy.state = 'alert';
                    enemy.alertTime = this.time.now;
                    enemy.targetX = this.player.x;
                    enemy.targetY = this.player.y;
                    enemy.setTint(0xff8888);
                }
            }
        });
    }

    playFootstep() {
        if (!this.audioCtx || !this.noiseBuffer) return;

        const now = this.audioCtx.currentTime;

        const noise = this.audioCtx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const lowpass = this.audioCtx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 600 + Math.random() * 200;
        lowpass.Q.value = 0.5;

        const highpass = this.audioCtx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 100 + Math.random() * 50;
        highpass.Q.value = 0.3;

        const noiseGain = this.audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0, now);
        noiseGain.gain.linearRampToValueAtTime(0.12, now + 0.008);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        noise.connect(lowpass);
        lowpass.connect(highpass);
        highpass.connect(noiseGain);
        noiseGain.connect(this.audioCtx.destination);

        noise.start(now);
        noise.stop(now + 0.12);

        const thump = this.audioCtx.createOscillator();
        thump.type = 'sine';
        thump.frequency.setValueAtTime(80 + Math.random() * 30, now);
        thump.frequency.exponentialRampToValueAtTime(30, now + 0.1);

        const thumpGain = this.audioCtx.createGain();
        thumpGain.gain.setValueAtTime(0, now);
        thumpGain.gain.linearRampToValueAtTime(0.15, now + 0.01);
        thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

        thump.connect(thumpGain);
        thumpGain.connect(this.audioCtx.destination);

        thump.start(now);
        thump.stop(now + 0.1);

        const isRunning = this.powerups[1].active;
        this.emitSound(
            isRunning ? 'running' : 'footstep',
            isRunning ? 0.20 : 0.12,
            isRunning ? 80 : 48
        );
    }

    playHeartbeatSynced(dangerLevel) {
        if (!this.sound || !this.cache.audio.exists('heartbeat')) return;

        const danger = dangerLevel || 0;
        const baseRate = 0.7 + danger * 0.8;

        const sfx = this.sound.add('heartbeat', {
            volume: 0.3 + danger * 0.3,
            rate: baseRate
        });
        sfx.play();

        this.emitSound('heartbeat', 0.08 + danger * 0.06, 32 + danger * 16);

        this.pollution = Math.min(this.maxPollution, this.pollution + 0.3);
        this.energy = Math.min(this.maxEnergy, this.energy + 0.5);
    }

    playLeechSound() {
        if (!this.audioCtx || !this.noiseBuffer) return;

        const now = this.audioCtx.currentTime;

        const noise = this.audioCtx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const bandpass = this.audioCtx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = 300 + Math.random() * 200;
        bandpass.Q.value = 8;

        const resonance = this.audioCtx.createBiquadFilter();
        resonance.type = 'peaking';
        resonance.frequency.value = 600 + Math.random() * 200;
        resonance.gain.value = 12;
        resonance.Q.value = 5;

        const distortion = this.audioCtx.createWaveShaper();
        const curve = new Float32Array(256);
        for (let i = 0; i < 256; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = (Math.PI + 3) * x / (Math.PI + 3 * Math.abs(x));
        }
        distortion.curve = curve;

        const gain = this.audioCtx.createGain();
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0.18, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

        noise.connect(bandpass);
        bandpass.connect(resonance);
        resonance.connect(distortion);
        distortion.connect(gain);
        gain.connect(this.audioCtx.destination);

        noise.start(now);
        noise.stop(now + 0.2);

        this.pulseLight(0.15);
    }

    playBellSound() {
        if (!this.audioCtx) return;

        const now = this.audioCtx.currentTime;
        const fundamentalFreqs = [880, 1320, 1760, 2640];
        const harmonics = [1, 1.5, 2, 3, 4.02];

        fundamentalFreqs.forEach((fund, i) => {
            harmonics.forEach((h, j) => {
                const freq = fund * h;
                if (freq > 8000) return;

                const osc = this.audioCtx.createOscillator();
                osc.type = 'sine';
                osc.frequency.value = freq;

                const harmonicGain = 0.08 / (j + 1);

                const gain = this.audioCtx.createGain();
                gain.gain.setValueAtTime(0, now + i * 0.06);
                gain.gain.linearRampToValueAtTime(harmonicGain, now + i * 0.06 + 0.005);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.5 - j * 0.05);

                osc.connect(gain);
                gain.connect(this.audioCtx.destination);

                osc.start(now + i * 0.06);
                osc.stop(now + i * 0.06 + 0.5);
            });
        });
    }

    playTwinkleSound() {
        if (!this.audioCtx) return;

        const now = this.audioCtx.currentTime;
        const freq = 2000 + Math.random() * 2000;

        const osc = this.audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;

        const gain = this.audioCtx.createGain();
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        osc.start(now);
        osc.stop(now + 0.15);
    }

    playAmbientDrone() {
        if (!this.audioCtx) return;

        const baseFreqs = [38, 41, 44, 48];
        const gains = [];

        baseFreqs.forEach((freq, i) => {
            const osc = this.audioCtx.createOscillator();
            osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
            osc.frequency.value = freq;

            const lfo = this.audioCtx.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.value = 0.08 + Math.random() * 0.15;

            const lfoGain = this.audioCtx.createGain();
            lfoGain.gain.value = 2 + Math.random() * 3;
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);

            const filter = this.audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 80 + i * 15;
            filter.Q.value = 1.5;

            const oscGain = this.audioCtx.createGain();
            oscGain.gain.value = 0.012;

            osc.connect(filter);
            filter.connect(oscGain);
            oscGain.connect(this.audioCtx.destination);

            osc.start();
            lfo.start();

            gains.push(oscGain);
        });

        this.ambientGain = gains[0];
        this.ambientGains = gains;
    }

    scheduleNextFlicker() {
        const delay = Phaser.Math.Between(5000, 10000);
        this.time.delayedCall(delay, () => {
            this.performFlicker();
            this.scheduleNextFlicker();
        });
    }

    performFlicker() {
        if (this.powerups && this.powerups[2].active) return;

        if (this.cache.audio.exists('heartbeat')) {
            const sfx = this.sound.add('heartbeat', { volume: 0.15, rate: 0.9 });
            sfx.play();
        }

        this.flickerTween = this.tweens.add({
            targets: this.darknessSprite,
            alpha: { from: 1, to: 0.3 },
            duration: 120,
            yoyo: true,
            repeat: 2,
            ease: 'Cubic.easeInOut'
        });

        this.time.addEvent({
            delay: 30,
            repeat: 10,
            callback: () => {
                const offX = Phaser.Math.Between(-1, 1);
                const offY = Phaser.Math.Between(-1, 1);
                this.darknessSprite.x = this.player.x + offX;
                this.darknessSprite.y = this.player.y + offY;
                this.flickerSprite.x = this.player.x + offX;
                this.flickerSprite.y = this.player.y + offY;
            }
        });
    }

    playerDeath() {
        if (this.isTransitioning) return;
        this.isTransitioning = true;

        if (this.audioCtx) {
            const now = this.audioCtx.currentTime;
            const osc = this.audioCtx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(200, now);
            osc.frequency.exponentialRampToValueAtTime(40, now + 0.5);

            const gain = this.audioCtx.createGain();
            gain.gain.setValueAtTime(0.5, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.5);
        }

        this.cameras.main.fadeOut(800, 255, 0, 0);
        this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
            this.scene.start('GameOverScene', { level: this.levelKey });
        });
    }

    update(time, delta) {
        if (!this.audioInitialized && !this.audioAttempted) {
            this.initAudio();
        }

        if (!this.isTransitioning) {
            this.levelTimer += delta;
            this.game.events.emit('timerUpdate', this.levelTimer);
        }

        let speed = 50;
        if (this.powerups[1].active) speed = 90;
        if (this.player.isPushing) speed *= 0.35;
        this.player.isPushing = false;

        let vx = 0;
        let vy = 0;

        if (this.keys.A.isDown) {
            vx = -1;
            this.player.setFlipX(true);
        } else if (this.keys.D.isDown) {
            vx = 1;
            this.player.setFlipX(false);
        }

        if (this.keys.W.isDown) vy = -1;
        else if (this.keys.S.isDown) vy = 1;

        if (vx !== 0 || vy !== 0) {
            const length = Math.sqrt(vx * vx + vy * vy);
            this.player.setVelocity((vx / length) * speed, (vy / length) * speed);
        } else {
            this.player.setVelocity(0);
        }

        const isMoving = vx !== 0 || vy !== 0;

        if (isMoving && !this.hasMoved) {
            this.hasMoved = true;
        }

        if (isMoving && time > this.nextFootstepTime) {
            this.playFootstep();
            this.pollution = Math.min(this.maxPollution, this.pollution + (this.powerups[1].active ? 1.5 : 0.8));
            this.nextFootstepTime = time + (this.powerups[1].active ? 180 : 350);
        }

        if (isMoving) {
            const regenRate = this.powerups[1].active ? 3.0 : 2.0;
            this.energy = Math.min(this.maxEnergy, this.energy + regenRate * delta / 1000);
        }

        this.drainingEnemiesCount = 0;

        this.enemies.getChildren().forEach(enemy => {
            const dist = Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y);

            enemy.setDepth(enemy.y > this.player.y ? 16 : 14);

            if (enemy.knockbackEnd && time < enemy.knockbackEnd) {
                if (enemy.body.velocity.x !== 0) {
                    enemy.setFlipX(enemy.body.velocity.x > 0);
                }
                return;
            }

            switch (enemy.state) {
                case 'idle':
                    enemy.setVelocity(0, 0);
                    enemy.setOrigin(0.5, 0.5);
                    enemy.clearTint();
                    enemy.killProgress = 0;

                    if (time - this.lastSoundTime < 100) {
                        const pollutionMult = 1 + (this.pollution / this.maxPollution);
                        const hearingRange = (this.lastSoundType === 'running' ? 80 :
                                             this.lastSoundType === 'footstep' ? 48 :
                                             this.lastSoundType === 'heartbeat' ? 32 : 0) * pollutionMult;
                        if (hearingRange > 0 && dist <= hearingRange) {
                            enemy.state = 'alert';
                            enemy.alertTime = this.time.now;
                            enemy.targetX = this.lastSoundX;
                            enemy.targetY = this.lastSoundY;
                        }
                    }
                    break;

                case 'alert':
                    enemy.setTint(0xffaaaa);
                    const pollutionSpeedMult = 1 + (this.pollution / this.maxPollution) * 0.5;
                    const alertSpeed = (enemy.type === 'bad2' ? 40 : 25) * pollutionSpeedMult;
                    const targetDist = Phaser.Math.Distance.Between(
                        enemy.x, enemy.y, enemy.targetX, enemy.targetY
                    );

                    if (targetDist > 8) {
                        this.physics.moveToObject(enemy, { x: enemy.targetX, y: enemy.targetY }, alertSpeed);
                    } else {
                        enemy.setVelocity(0, 0);
                    }

                    if (enemy.body.velocity.x !== 0) {
                        enemy.setFlipX(enemy.body.velocity.x > 0);
                    }

                    if (time - this.lastSoundTime < 100) {
                        const newHearingRange = this.lastSoundType === 'running' ? 80 :
                                                this.lastSoundType === 'footstep' ? 48 : 32;
                        if (dist <= newHearingRange) {
                            enemy.targetX = this.lastSoundX;
                            enemy.targetY = this.lastSoundY;
                            enemy.alertTime = time;
                        }
                    }

                    if (time - enemy.alertTime > 3000) {
                        enemy.state = 'idle';
                        enemy.killProgress = 0;
                    }

                    if (dist <= 16) {
                        enemy.killProgress += delta / 4500;
                        enemy.setTint(0xff0000);

                        this.drainingEnemiesCount++;

                        if (!this.audioCtx || !this.noiseBuffer) break;
                        if (time > this.nextLeechTime) {
                            this.playLeechSound();
                            this.pollution = Math.min(this.maxPollution, this.pollution + 1.0);
                            const baseDelay = 450;
                            this.nextLeechTime = time + (baseDelay / Math.pow(this.drainingEnemiesCount, 0.6)) + (Math.random() * 50);
                        }

                        if (enemy.killProgress >= 1) {
                            this.playerDeath();
                        }
                    } else {
                        enemy.killProgress = Math.max(0, enemy.killProgress - delta / 2000);
                        if (enemy.killProgress <= 0) {
                            enemy.clearTint();
                        }
                    }
                    break;
            }
        });

        if (this.drainingEnemiesCount > 0) {
            this.energy = Math.min(this.maxEnergy, this.energy + 1.5 * this.drainingEnemiesCount * delta / 1000);
        }

        let maxKillProgress = 0;
        this.enemies.getChildren().forEach(enemy => {
            if (enemy.killProgress > maxKillProgress) {
                maxKillProgress = enemy.killProgress;
            }
        });

        if (this.regenPoints) {
            this.regenPoints.getChildren().forEach(station => {
                station.setDepth(station.y > this.player.y ? 16 : 14);

                const stationDist = Phaser.Math.Distance.Between(
                    this.player.x, this.player.y, station.x, station.y
                );

                if (stationDist <= 20) {
                    if (this.pollution > 0) {
                        this.pollution = Math.max(0, this.pollution - 8 * delta / 1000);
                    }
                    this.energy = Math.min(this.maxEnergy, this.energy + 4 * delta / 1000);
                    if (time > station.cooldownEnd) {
                        this.playTwinkleSound();
                        this.pollution = Math.min(this.maxPollution, this.pollution + 0.5);
                        this.pulseLight(0.06);
                        station.cooldownEnd = time + 180;

                        this.enemies.getChildren().forEach(enemy => {
                            if (enemy.state === 'idle') {
                                const enemyDist = Phaser.Math.Distance.Between(
                                    station.x, station.y, enemy.x, enemy.y
                                );
                                if (enemyDist <= 96) {
                                    enemy.state = 'alert';
                                    enemy.alertTime = time;
                                    enemy.targetX = station.x;
                                    enemy.targetY = station.y;
                                    enemy.setTint(0xff8888);
                                }
                            }
                        });
                    }
                }
            });
        }

        if (Phaser.Input.Keyboard.JustDown(this.powerKeys.ONE) && time > this.powerups[1].nextTime && this.energy >= this.powerups[1].cost) {
            this.energy -= this.powerups[1].cost;
            this.powerups[1].active = true;
            this.powerups[1].deactivateTime = time + this.powerups[1].activeDuration;
            this.powerups[1].nextTime = time + this.powerups[1].cooldownDuration;
            this.game.events.emit('powerupActivated', { id: 1, cooldown: this.powerups[1].cooldownDuration });
        }
        if (this.powerups[1].active && time > this.powerups[1].deactivateTime) {
            this.powerups[1].active = false;
        }

        if (Phaser.Input.Keyboard.JustDown(this.powerKeys.TWO) && time > this.powerups[2].nextTime && this.energy >= this.powerups[2].cost) {
            this.energy -= this.powerups[2].cost;
            this.powerups[2].active = true;
            this.powerups[2].deactivateTime = time + this.powerups[2].activeDuration;
            this.powerups[2].nextTime = time + this.powerups[2].cooldownDuration;
            this.game.events.emit('powerupActivated', { id: 2, cooldown: this.powerups[2].cooldownDuration });

            this.pulseLight(1.5);
            this.pollution = Math.min(this.maxPollution, this.pollution + 3.0);

            if (this.flickerTween && this.flickerTween.isPlaying()) {
                this.flickerTween.stop();
                this.darknessSprite.alpha = 1;
            }

            if (this.audioCtx) {
                const now = this.audioCtx.currentTime;
                const noise = this.audioCtx.createBufferSource();
                noise.buffer = this.noiseBuffer;

                const gain = this.audioCtx.createGain();
                gain.gain.setValueAtTime(0.6, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

                noise.connect(gain);
                gain.connect(this.audioCtx.destination);
                noise.start(now);
                noise.stop(now + 0.4);
            }

            if (this.enemies) {
                this.enemies.getChildren().forEach(enemy => {
                    const dist = Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y);
                    if (dist <= 80) {
                        enemy.knockbackEnd = time + 1500;
                        enemy.state = 'idle';
                        enemy.clearTint();
                        enemy.killProgress = 0;
                        const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, enemy.y);
                        enemy.setVelocity(Math.cos(angle) * 150, Math.sin(angle) * 150);
                    }
                });
            }
        }
        if (this.powerups[2].active && time > this.powerups[2].deactivateTime) {
            this.powerups[2].active = false;
        }

        if (Phaser.Input.Keyboard.JustDown(this.powerKeys.THREE) && time > this.powerups[3].nextTime && this.energy >= this.powerups[3].cost) {
            this.energy -= this.powerups[3].cost;
            this.powerups[3].active = true;
            this.powerups[3].deactivateTime = time + this.powerups[3].activeDuration;
            this.powerups[3].nextTime = time + this.powerups[3].cooldownDuration;
            this.game.events.emit('powerupActivated', { id: 3, cooldown: this.powerups[3].cooldownDuration });
        }

        if (this.powerups[3].active && time > this.powerups[3].deactivateTime) {
            this.powerups[3].active = false;
        }

        if (this.powerups[3].active && this.exitPoint) {
            const cam = this.cameras.main;
            const bounds = cam.worldView;
            const onScreen = bounds.contains(this.exitPoint.x, this.exitPoint.y);

            if (onScreen) {
                this.game.events.emit('compassUpdate', { active: true, onScreen: true, time });
            } else {
                const angle = Phaser.Math.Angle.Between(bounds.centerX, bounds.centerY, this.exitPoint.x, this.exitPoint.y);
                this.game.events.emit('compassUpdate', { active: true, onScreen: false, angle, time });
            }
        } else {
            this.game.events.emit('compassUpdate', { active: false });
        }

        this.currentLightRadius = Phaser.Math.Linear(
            this.currentLightRadius,
            this.baseLightRadius,
            this.lightDecaySpeed * delta / 1000
        );

        const cam2 = this.cameras.main;
        const viewW = cam2.width / cam2.zoom;
        const viewH = cam2.height / cam2.zoom;
        const minScale = (Math.sqrt(viewW * viewW + viewH * viewH) / 2 + Math.max(viewW, viewH) / 2) * 2 / this.darknessTextureSize;

        if (this.powerups[2].active) {
            this.darknessSprite.setScale(2.0);
            this.flickerSprite.setScale(2.0);
        } else {
            const safeScale = Math.max(this.currentLightRadius, minScale);
            this.darknessSprite.setScale(safeScale);
            this.flickerSprite.setScale(safeScale);
        }

        this.darknessSprite.setPosition(this.player.x, this.player.y);
        this.flickerSprite.setPosition(this.player.x, this.player.y);

        if (this.ambientGains) {
            const pollutionRatio = this.pollution / this.maxPollution;
            const vol = 0.02 + pollutionRatio * 0.06;
            this.ambientGains.forEach(g => { g.gain.value = vol; });
        }

        if (maxKillProgress > 0) {
            this.cameras.main.setAlpha(1 - maxKillProgress * 0.4);
        } else {
            this.cameras.main.setAlpha(1);
        }

        this.game.events.emit('energyUpdate', this.energy);

        this.pollution = Math.max(0, this.pollution - this.pollutionDecayRate * delta / 1000);
        this.game.events.emit('pollutionUpdate', this.pollution);

        const shouldBeat = this.hasMoved || this.drainingEnemiesCount > 0;
        if (shouldBeat && time > this.nextHeartbeatTime) {
            const energyRatio = Math.max(0, this.energy / this.maxEnergy);
            let beatInterval = 600 + (energyRatio * 1400);

            if (this.drainingEnemiesCount > 0) {
                const dangerFactor = Math.min(this.drainingEnemiesCount, 5) / 5;
                beatInterval = Phaser.Math.Linear(beatInterval, 150, dangerFactor);
            }

            this.playHeartbeatSynced(this.drainingEnemiesCount);
            this.nextHeartbeatTime = time + beatInterval;
        }

        if (this.energy < 30) {
            const shakeIntensity = (30 - this.energy) / 30 * 0.3;
            this.cameras.main.shake(50, shakeIntensity * 0.0005);
        }
    }
}

class GameOverScene extends Phaser.Scene {
    constructor() {
        super('GameOverScene');
    }

    init(data) {
        this.levelToRestart = data.level || 'level1';
    }

    create() {
        if (this.scene.isActive('UIScene')) {
            this.scene.stop('UIScene');
        }

        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        this.add.rectangle(width / 2, height / 2, width * 2, height * 2, 0xff0000);

        this.cameras.main.fadeIn(800, 0, 0, 0);

        this.add.text(width / 2, height / 2 - 100, 'YOU WERE CONSUMED', {
            fontFamily: '"Rubik Storm"',
            fontSize: '48px',
            color: '#ffffff',
            align: 'center',
            wordWrap: { width: 700 }
        }).setOrigin(0.5);

        const buttonStyle = {
            fontFamily: '"Rethink Sans"',
            fontSize: '28px',
            color: '#ffffff',
            backgroundColor: '#1a1a1a',
            padding: { x: 30, y: 12 }
        };

        const respawnButton = this.add.text(width / 2, height / 2 + 60, 'RESPAWN', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        const menuButton = this.add.text(width / 2, height / 2 + 140, 'BACK TO MAIN MENU', buttonStyle)
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        respawnButton.on('pointerdown', () => {
            this.cameras.main.fadeOut(500, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                this.scene.start('MainScene', { level: this.levelToRestart });
            });
        });

        menuButton.on('pointerdown', () => {
            this.cameras.main.fadeOut(500, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                this.scene.start('TitleScene');
            });
        });

        [respawnButton, menuButton].forEach(btn => {
            btn.on('pointerover', () => btn.setBackgroundColor('#333333'));
            btn.on('pointerout', () => btn.setBackgroundColor('#1a1a1a'));
        });
    }
}

class EndScene extends Phaser.Scene {
    constructor() {
        super('EndScene');
    }

    create() {
        if (this.scene.isActive('UIScene')) {
            this.scene.stop('UIScene');
        }

        this.cameras.main.fadeIn(2000, 0, 0, 0);

        const width = this.cameras.main.width;
        const height = this.cameras.main.height;

        this.add.text(width / 2, height / 2 - 120, 'THE END', {
            fontFamily: '"Rubik Storm"',
            fontSize: '80px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const bodyText = "Thank you for playing!\n\nThis game was made for X-Celsior'26's Game Jam\nby The Heritage School team\nby Kabir Mukherjee and Pranay Gupta.";

        this.add.text(width / 2, height / 2 + 60, bodyText, {
            fontFamily: '"Rethink Sans"',
            fontSize: '24px',
            color: '#cccccc',
            align: 'center',
            lineSpacing: 10,
            wordWrap: { width: 600 }
        }).setOrigin(0.5);

        const btn = this.add.text(width / 2, height - 80, 'BACK TO TITLE', {
            fontFamily: '"Rethink Sans"',
            fontSize: '20px',
            color: '#888888',
            backgroundColor: '#111111',
            padding: { x: 20, y: 10 }
        })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
            this.cameras.main.fadeOut(1000, 0, 0, 0);
            this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
                this.scene.start('TitleScene');
            });
        });

        btn.on('pointerover', () => btn.setColor('#ffffff'));
        btn.on('pointerout', () => btn.setColor('#888888'));
    }
}


class UIScene extends Phaser.Scene {
    constructor() {
        super({ key: 'UIScene', active: false });
    }

    preload() {
        this.load.image('icon1', 'assets/1.png');
        this.load.image('icon2', 'assets/2.png');
        this.load.image('icon3', 'assets/3.png');
    }

    create() {
        const W = this.cameras.main.width;
        const H = this.cameras.main.height;
        const baseX = W * 0.075;
        const baseY = H * 0.133;

        this.add.rectangle(baseX + 6, baseY + 6, 45, 92, 0x000000, 0.6);
        this.add.rectangle(baseX + 6, baseY - 46, 20, 12, 0x000000, 0.6);
        this.add.rectangle(baseX, baseY - 50, 20, 12, 0x1a1a1a);
        this.add.rectangle(baseX, baseY - 50, 12, 8, 0x94a3b8);
        this.add.rectangle(baseX, baseY, 45, 92, 0x1a1a1a);
        this.add.rectangle(baseX, baseY, 35, 82, 0x222222);

        this.energyFill = this.add.rectangle(baseX, baseY + 41, 30, 78, 0x3b82f6).setOrigin(0.5, 1);
        this.add.rectangle(baseX - 10, baseY, 5, 78, 0xffffff, 0.15);

        const pollX = baseX + 38;
        this.add.rectangle(pollX + 4, baseY + 6, 34, 92, 0x000000, 0.6);
        this.add.rectangle(pollX, baseY, 30, 92, 0x1a1a1a);
        this.add.rectangle(pollX, baseY, 22, 82, 0x222222);
        this.pollutionFill = this.add.rectangle(pollX, baseY + 41, 18, 78, 0x22c55e).setOrigin(0.5, 1);
        this.add.rectangle(pollX - 7, baseY, 4, 78, 0xffffff, 0.15);

        this.targetPct = 0.75;
        this.currentPct = 0.75;
        this.targetPollPct = 0;
        this.currentPollPct = 0;

        this.powerupUI = {};
        const startX = W * 0.8;
        const startY = H * 0.9;
        const spacing = Math.min(60, W * 0.075);

        for (let i = 1; i <= 3; i++) {
            const x = startX + (i - 1) * spacing;

            this.add.rectangle(x, startY, 50, 50, 0x1a1a1a).setStrokeStyle(2, 0x444444);

            const icon = this.add.image(x, startY, `icon${i}`);
            icon.setDisplaySize(40, 40);

            const overlay = this.add.rectangle(x, startY + 24, 48, 48, 0xffffff, 0.5);
            overlay.setOrigin(0.5, 1);
            overlay.scaleY = 0;

            this.powerupUI[i] = {
                overlay: overlay,
                cooldownEnd: 0,
                cooldownTotal: 1
            };
        }

        this.compassGfx = this.add.graphics();
        this.compassGfx.setDepth(100);
        this.compassData = { active: false };

        this.timerText = this.add.text(20, H - 20, '00:00', {
            fontFamily: '"Rethink Sans"',
            fontSize: '24px',
            color: '#ffffff',
            alpha: 0.8
        }).setOrigin(0, 1);

        this.onEnergyUpdate = (energy) => {
            this.targetPct = energy / 100;
        };
        this.onPollutionUpdate = (pollution) => {
            this.targetPollPct = pollution / 100;
        };
        this.onPowerupActivated = (data) => {
            const ui = this.powerupUI[data.id];
            if (ui) {
                ui.cooldownEnd = this.time.now + data.cooldown;
                ui.cooldownTotal = data.cooldown;
            }
        };
        this.onCompassUpdate = (data) => {
            this.compassData = data;
        };
        this.onTimerUpdate = (timerMs) => {
            const totalSeconds = Math.floor(timerMs / 1000);
            const minutes = Math.floor(totalSeconds / 60);
            const seconds = totalSeconds % 60;
            this.timerText.setText(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        };

        this.game.events.on('energyUpdate', this.onEnergyUpdate);
        this.game.events.on('pollutionUpdate', this.onPollutionUpdate);
        this.game.events.on('powerupActivated', this.onPowerupActivated);
        this.game.events.on('compassUpdate', this.onCompassUpdate);
        this.game.events.on('timerUpdate', this.onTimerUpdate);

        this.scale.on('resize', () => {
            this.repositionUI();
        });

        this.events.once('shutdown', () => {
            this.game.events.off('energyUpdate', this.onEnergyUpdate);
            this.game.events.off('pollutionUpdate', this.onPollutionUpdate);
            this.game.events.off('powerupActivated', this.onPowerupActivated);
            this.game.events.off('compassUpdate', this.onCompassUpdate);
            this.game.events.off('timerUpdate', this.onTimerUpdate);
        });
    }

    repositionUI() {
        const W = this.cameras.main.width;
        const H = this.cameras.main.height;
        if (this.timerText) {
            this.timerText.setPosition(20, H - 20);
        }
        if (this.compassGfx) {
            this.compassGfx.clear();
        }
    }

    update() {
        this.currentPct = Phaser.Math.Linear(this.currentPct, this.targetPct, 0.1);
        this.energyFill.scaleY = this.currentPct;

        this.currentPollPct = Phaser.Math.Linear(this.currentPollPct, this.targetPollPct, 0.1);
        this.pollutionFill.scaleY = this.currentPollPct;

        let pollColor;
        if (this.currentPollPct < 0.3) {
            pollColor = Phaser.Display.Color.ValueToColor(0x22c55e);
        } else if (this.currentPollPct < 0.7) {
            const t = (this.currentPollPct - 0.3) / 0.4;
            pollColor = Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.ValueToColor(0x22c55e),
                Phaser.Display.Color.ValueToColor(0xeab308),
                100, t * 100
            );
        } else {
            const t = (this.currentPollPct - 0.7) / 0.3;
            pollColor = Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.ValueToColor(0xeab308),
                Phaser.Display.Color.ValueToColor(0xef4444),
                100, t * 100
            );
        }
        this.pollutionFill.fillColor = Phaser.Display.Color.GetColor(pollColor.r, pollColor.g, pollColor.b);

        let color;
        if (this.currentPct > 0.6) {
            const t = (this.currentPct - 0.6) / 0.4;
            color = Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.ValueToColor(0x8b5cf6),
                Phaser.Display.Color.ValueToColor(0x3b82f6),
                100, t * 100
            );
        } else if (this.currentPct > 0.2) {
            const t = (this.currentPct - 0.2) / 0.4;
            color = Phaser.Display.Color.Interpolate.ColorWithColor(
                Phaser.Display.Color.ValueToColor(0xef4444),
                Phaser.Display.Color.ValueToColor(0x8b5cf6),
                100, t * 100
            );
        } else {
            color = Phaser.Display.Color.ValueToColor(0xef4444);
        }

        this.energyFill.fillColor = Phaser.Display.Color.GetColor(color.r, color.g, color.b);

        this.compassGfx.clear();
        if (this.compassData.active) {
            const W = this.cameras.main.width;
            const H = this.cameras.main.height;
            const pulseAlpha = Math.abs(Math.sin(this.compassData.time / 200)) * 0.8 + 0.2;

            if (this.compassData.onScreen) {
                this.compassGfx.lineStyle(4, 0xff0000, pulseAlpha * 0.8);
                this.compassGfx.strokeRect(0, 0, W, H);
            } else {
                const angle = this.compassData.angle;
                const halfW = W / 2;
                const halfH = H / 2;

                const tanA = Math.tan(angle);
                let edgeX, edgeY;
                if (Math.abs(Math.cos(angle)) * halfH > Math.abs(Math.sin(angle)) * halfW) {
                    edgeX = Math.cos(angle) > 0 ? halfW : -halfW;
                    edgeY = edgeX * tanA;
                } else {
                    edgeY = Math.sin(angle) > 0 ? halfH : -halfH;
                    edgeX = edgeY / tanA;
                }
                edgeX = Phaser.Math.Clamp(halfW + edgeX, 10, W - 10);
                edgeY = Phaser.Math.Clamp(halfH + edgeY, 10, H - 10);

                this.compassGfx.fillStyle(0xff0000, pulseAlpha * 0.4);
                this.compassGfx.fillCircle(edgeX, edgeY, 10);
                this.compassGfx.fillStyle(0xff0000, pulseAlpha);
                this.compassGfx.fillCircle(edgeX, edgeY, 4);
            }
        }

        const now = this.time.now;
        for (let i = 1; i <= 3; i++) {
            const ui = this.powerupUI[i];
            if (now < ui.cooldownEnd) {
                const remaining = ui.cooldownEnd - now;
                ui.overlay.scaleY = remaining / ui.cooldownTotal;
            } else {
                ui.overlay.scaleY = 0;
            }
        }
    }
}


const config = {
    type: Phaser.CANVAS,
    parent: 'game-container',
    backgroundColor: '#000000',
    pixelArt: true,
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: [TitleScene, MainScene, GameOverScene, EndScene, UIScene]
};

const game = new Phaser.Game(config);
