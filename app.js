class TakahashiGame {
    constructor() {
        this.setupElements();
        this.setupState();
        this.setupEvents();
    }

    setupElements() {
        // Screens
        this.menuScreen = document.getElementById('menu-screen');
        this.gameScreen = document.getElementById('game-screen');
        this.resultScreen = document.getElementById('result-screen');

        // Logic display
        this.timerDisplay = document.getElementById('timer');
        this.scoreDisplay = document.getElementById('score');
        this.targetKeyDisplay = document.getElementById('target-key');
        this.nextKeyLabel = document.getElementById('next-key-label');
        this.finalScoreDisplay = document.getElementById('final-score');
        this.resultTitle = document.getElementById('result-title');
        this.recordMessage = document.getElementById('record-message');

        // Buttons
        this.modeButtons = document.querySelectorAll('.mode-btn');
        this.mainButton = document.getElementById('main-button');
        this.retryBtn = document.getElementById('retry-btn');
        this.backBtn = document.getElementById('back-btn');
        this.particleContainer = document.getElementById('particles');
    }

    setupState() {
        this.currentMode = null;
        this.score = 0;
        this.timeLeft = 0;
        this.isActive = false;
        this.timer = null;
        this.targetKey = null;
        this.keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
        this.startTime = 0;
    }

    setupEvents() {
        // モード選択
        this.modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.getAttribute('data-mode');
                this.startMode(mode);
            });
        });

        // 打鍵アクション (クリック/タップ)
        const handleTap = (e) => {
            e.preventDefault();
            this.handleAction('click');
        };
        this.mainButton.addEventListener('mousedown', handleTap);
        this.mainButton.addEventListener('touchstart', handleTap, { passive: false });
        
        // 打鍵アクション (キーボード)
        window.addEventListener('keydown', (e) => {
            // ゲーム中以外はキー入力を無視（ただしボタンのEnter等はブラウザ標準に任せる）
            if (!this.gameScreen.classList.contains('active')) return;
            if (e.repeat) return;
            this.handleAction(e.key.toUpperCase());
        });

        // リトライ & 戻る
        this.retryBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.startMode(this.currentMode);
        });
        this.backBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.switchScreen('menu');
        });
    }

    switchScreen(screenName) {
        // 全画面のactiveを一旦削除
        [this.menuScreen, this.gameScreen, this.resultScreen].forEach(s => s.classList.remove('active'));

        // 指定された画面を有効化
        if (screenName === 'menu') this.menuScreen.classList.add('active');
        if (screenName === 'game') this.gameScreen.classList.add('active');
        if (screenName === 'result') this.resultScreen.classList.add('active');
    }

    startMode(mode) {
        this.currentMode = mode;
        this.score = 0;
        this.isActive = false;
        this.timer = null;
        this.scoreDisplay.innerText = '0';
        
        if (mode === 'speed') {
            this.timeLeft = 1.0;
            this.targetKey = 'SPACE';
            this.targetKeyDisplay.innerText = '␣';
            this.nextKeyLabel.innerText = 'PRESS SPACE TO START!';
        } else if (mode === 'endurance') {
            this.timeLeft = 10.0;
            this.targetKey = 'ENTER';
            this.targetKeyDisplay.innerText = '⏎';
            this.nextKeyLabel.innerText = 'PRESS ENTER TO START!';
        } else if (mode === 'random') {
            this.timeLeft = 10.0;
            this.nextKeyLabel.innerText = 'READY?';
            this.setRandomKey();
        }

        this.updateTimerDisplay();
        this.switchScreen('game');
    }

    setRandomKey() {
        this.targetKey = this.keys[Math.floor(Math.random() * this.keys.length)];
        this.targetKeyDisplay.innerText = this.targetKey;
        this.nextKeyLabel.innerText = 'PRESS:';
    }

    handleAction(inputType) {
        if (!this.gameScreen.classList.contains('active')) return;

        // キー名を正規化 (SPACE, ENTER 等)
        let normalizedInput = inputType;
        if (inputType === ' ') normalizedInput = 'SPACE';

        // ゲーム開始タイミングの制御
        if (!this.isActive) {
            // 指定された特定のキー以外では開始しない (クリックも不可に変更)
            if (normalizedInput !== this.targetKey) return;
            this.startGame();
        }

        // 入力判定
        if (normalizedInput === this.targetKey) {
            this.registerHit();
            if (this.currentMode === 'random') {
                this.setRandomKey();
            }
        } else if (normalizedInput !== 'click') {
            // ミスタッチ演出
            this.targetKeyDisplay.style.color = 'var(--accent-color)';
            setTimeout(() => this.targetKeyDisplay.style.color = '', 100);
        }
    }

    startGame() {
        this.isActive = true;
        this.startTime = Date.now();
        this.nextKeyLabel.innerText = 'KEEP HITTING!';
        
        const duration = this.timeLeft * 1000;
        const endTime = this.startTime + duration;

        this.timer = setInterval(() => {
            const now = Date.now();
            const remaining = Math.max(0, (endTime - now) / 1000);
            this.timeLeft = remaining;
            this.updateTimerDisplay();

            if (remaining <= 0) {
                this.endGame();
            }
        }, 10);
    }

    registerHit() {
        if (!this.isActive && this.currentMode !== 'speed' && this.currentMode !== 'endurance') return;
        
        this.score++;
        this.scoreDisplay.innerText = this.score;
        this.scoreDisplay.classList.remove('hit-anim');
        void this.scoreDisplay.offsetWidth; // 
        this.scoreDisplay.classList.add('hit-anim');
        
        this.createParticles();
    }

    updateTimerDisplay() {
        this.timerDisplay.innerText = this.timeLeft.toFixed(2);
    }

    endGame() {
        this.isActive = false;
        clearInterval(this.timer);
        
        this.finalScoreDisplay.innerText = this.score;
        
        // ランク評価
        let msg = '';
        if (this.currentMode === 'speed') {
            const speed = this.score / 1;
            if (speed >= 16) msg = '伝説の16連打達成！ (Rank: S)';
            else if (speed >= 12) msg = '達人級のスピード！ (Rank: A)';
            else if (speed >= 8) msg = 'なかなかの速さです (Rank: B)';
            else msg = 'もっと修行が必要です (Rank: C)';
        } else if (this.currentMode === 'endurance') {
            if (this.score >= 120) msg = '指が燃えている！超人！ (Rank: S)';
            else if (this.score >= 80) msg = '素晴らしいスタミナ！ (Rank: A)';
            else if (this.score >= 50) msg = '平均以上の実力！ (Rank: B)';
            else msg = '1秒間16連打を目指そう (Rank: C)';
        } else if (this.currentMode === 'random') {
            if (this.score >= 40) msg = '神の反射神経！ (Rank: S)';
            else if (this.score >= 30) msg = 'エリート層の反応！ (Rank: A)';
            else if (this.score >= 20) msg = '標準的な反応速度です (Rank: B)';
            else msg = '落ち着いてキーを見よう (Rank: C)';
        }
        
        this.recordMessage.innerText = msg;
        this.switchScreen('result');
    }

    createParticles() {
        const rect = this.mainButton.getBoundingClientRect();
        for (let i = 0; i < 5; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            const size = Math.random() * 8 + 4;
            p.style.width = `${size}px`;
            p.style.height = `${size}px`;
            
            const x = rect.left + rect.width / 2;
            const y = rect.top + rect.height / 2;
            p.style.left = `${x}px`;
            p.style.top = `${y}px`;
            
            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 10 + 5;
            const vx = Math.cos(angle) * velocity;
            const vy = Math.sin(angle) * velocity;
            
            document.body.appendChild(p);
            
            let pos = { x, y };
            let opacity = 1;
            
            const anim = setInterval(() => {
                pos.x += vx;
                pos.y += vy;
                opacity -= 0.05;
                p.style.left = `${pos.x}px`;
                p.style.top = `${pos.y}px`;
                p.style.opacity = opacity;
                
                if (opacity <= 0) {
                    clearInterval(anim);
                    p.remove();
                }
            }, 16);
        }
    }
}

// ゲーム起動
window.addEventListener('blur', () => {
    // タブが切り替わったらポーズするなどの処理を入れることも可能
});

document.addEventListener('DOMContentLoaded', () => {
    new TakahashiGame();
});
