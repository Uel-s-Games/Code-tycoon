export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  init() {
    this.money = 1000;
    this.reputation = 0;
    this.experience = 0;

    this.developers = [];
    this.maxDevelopers = 10;

    this.activeProjects = [];
    this.completedProjects = 0;

    this.languages = {
      JavaScript: { cost: 0, multiplier: 1.0, unlocked: true, color: 0xf7df1e, icon: "🟨" },
      Python: { cost: 3300, multiplier: 1.2, unlocked: false, color: 0x3776ab, icon: "🐍" },
      Java: { cost: 15000, multiplier: 1.5, unlocked: false, color: 0xed8b00, icon: "☕" },
      "C++": { cost: 71000, multiplier: 2.0, unlocked: false, color: 0x00599c, icon: "⚡" },
      Rust: { cost: 155000, multiplier: 2.5, unlocked: false, color: 0xce422b, icon: "🦀" },
      Go: { cost: 340000, multiplier: 1.8, unlocked: false, color: 0x00add8, icon: "🐹" },
    };

    this.currentLanguage = "JavaScript";

    this.hireCost = 100;

    this.uiElements = {};
    this.animations = {};
    
    this.colors = {
      primary: 0x00d4ff,
      secondary: 0x7c3aed,
      success: 0x10b981,
      warning: 0xf59e0b,
      danger: 0xef4444,
      dark: 0x0f172a,
      darker: 0x020617,
      light: 0xf8fafc,
      gray: 0x64748b,
      darkGray: 0x334155
    };

    this.languageLevels = {};
    Object.keys(this.languages).forEach((name) => {
      this.languageLevels[name] = 0;
    });
    
    this.languageEvolveBase = { money: 1000, reputation: 200, experience: 50 };
    this.languageEvolveScale = 1.9; 
    
    this.languageOrder = Object.keys(this.languages);
    this.languageSwitchThreshold = 3;
    this.languageSwitchBaseCost = 3000;
    this.languageSwitchScale = 2.2; 
    this.languageSwitches = 0; 
    this.globalPrestigeMultiplier = 1.0; 
  }

  create() {
    this.cameras.main.setBackgroundColor(this.colors.darker);
    
    this.createAnimatedBackground();
    
    this.createMainTitle();
    
    this.createStatsPanel();
    this.createDeveloperPanel();
    this.createLanguagePanel();
    this.createProjectPanel();
    this.createActionButtons();
    
    this.createParticleEffects();

    this.ensureAtLeastOneProject();

    this.time.addEvent({
      delay: 2000,
      callback: this.gameLoop,
      callbackScope: this,
      loop: true,
    });

    this.updateUI();
  }

  createAnimatedBackground() {
    for (let i = 0; i < 20; i++) {
      const x = Phaser.Math.Between(0, this.cameras.main.width);
      const y = Phaser.Math.Between(0, this.cameras.main.height);
      const size = Phaser.Math.Between(2, 6);
      
      const star = this.add.circle(x, y, size, this.colors.primary, 0.1);
      
      this.tweens.add({
        targets: star,
        alpha: { from: 0.1, to: 0.8 },
        duration: Phaser.Math.Between(2000, 4000),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }
  }

  createMainTitle() {
    const title = this.add.text(this.cameras.main.width / 2, 50, "💻 CODE TYCOON", {
      fontSize: "48px",
      fontFamily: "Inter",
      fontWeight: "700",
      color: "#ffffff",
      stroke: "#00d4ff",
      strokeThickness: 2,
      shadow: {
        offsetX: 0,
        offsetY: 4,
        color: "#00d4ff",
        blur: 8,
        fill: true
      }
    }).setOrigin(0.5);

    this.tweens.add({
      targets: title,
      scaleX: 1.05,
      scaleY: 1.05,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  createStatsPanel() {
    const panelWidth = 280;
    const panelHeight = 350;
    const x = 150;
    const y = 200;

    const panelBg = this.add.graphics();
    panelBg.fillGradientStyle(this.colors.dark, this.colors.dark, this.colors.darkGray, this.colors.darkGray);
    panelBg.fillRoundedRect(x - panelWidth/2, y - panelHeight/2, panelWidth, panelHeight, 16);
    panelBg.lineStyle(2, this.colors.primary, 0.8);
    panelBg.strokeRoundedRect(x - panelWidth/2, y - panelHeight/2, panelWidth, panelHeight, 16);

    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.3);
    shadow.fillRoundedRect(x - panelWidth/2 + 4, y - panelHeight/2 + 4, panelWidth, panelHeight, 16);

    const title = this.add.text(x, y - 160, "📊 ESTATÍSTICAS", {
      fontSize: "20px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#00d4ff",
      stroke: "#000000",
      strokeThickness: 1
    }).setOrigin(0.5);

    const statsY = y - 120;
    const lineHeight = 35;

    this.uiElements.moneyText = this.createStatText(x, statsY, "💰", "Dinheiro", "$0");
    this.uiElements.reputationText = this.createStatText(x, statsY + lineHeight, "⭐", "Reputação", "0");
    this.uiElements.experienceText = this.createStatText(x, statsY + lineHeight * 2, "📈", "Experiência", "0");
    this.uiElements.developersText = this.createStatText(x, statsY + lineHeight * 3, "👨‍💻", "Desenvolvedores", "0/10");
    this.uiElements.projectsText = this.createStatText(x, statsY + lineHeight * 4, "📋", "Projetos", "0");
    this.uiElements.languageText = this.createStatText(x, statsY + lineHeight * 5, "💻", "Linguagem", "JavaScript");
    this.uiElements.salaryText = this.createStatText(x, statsY + lineHeight * 6, "💸", "Salários", "$0/ciclo");
  }

  createStatText(x, y, icon, label, value) {
    const container = this.add.container(x, y);
    
    const iconText = this.add.text(-120, 0, icon, {
      fontSize: "18px",
      fontFamily: "Inter"
    }).setOrigin(0.5, 0.5);
    
    const labelText = this.add.text(-80, -8, label, {
      fontSize: "14px",
      fontFamily: "Inter",
      fontWeight: "500",
      color: "#94a3b8"
    }).setOrigin(0, 0.5);
    
    const valueText = this.add.text(80, 0, value, {
      fontSize: "16px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#ffffff"
    }).setOrigin(1, 0.5);
    
    container.add([iconText, labelText, valueText]);
    return { container, valueText };
  }

  createDeveloperPanel() {
    const panelWidth = 400;
    const panelHeight = 400;
    const x = this.cameras.main.width / 2;
    const y = 300;

    const panelBg = this.add.graphics();
    panelBg.fillGradientStyle(this.colors.dark, this.colors.dark, this.colors.darkGray, this.colors.darkGray);
    panelBg.fillRoundedRect(x - panelWidth/2, y - panelHeight/2, panelWidth, panelHeight, 16);
    panelBg.lineStyle(2, this.colors.primary, 0.8);
    panelBg.strokeRoundedRect(x - panelWidth/2, y - panelHeight/2, panelWidth, panelHeight, 16);

    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.3);
    shadow.fillRoundedRect(x - panelWidth/2 + 4, y - panelHeight/2 + 4, panelWidth, panelHeight, 16);

    const title = this.add.text(x, y - 180, "👨‍💻 DESENVOLVEDORES", {
      fontSize: "20px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#00d4ff",
      stroke: "#000000",
      strokeThickness: 1
    }).setOrigin(0.5);

    this.uiElements.developerList = this.add.text(x - 180, y - 150, "", {
      fontSize: "13px",
      fontFamily: "Inter",
      wordWrap: { width: 360 },
      lineSpacing: 8
    });

    this.createDeveloperButtons(x, y + 80);
  }

  createDeveloperButtons(x, y) {
    console.log("Criando botões de desenvolvedor em:", x, y);
    
    const hireCost = Math.round(this.hireCost * 1.3) 
    const hireButton = this.createModernButton(x - 100, y + 180, 180, 50, "Contratar $ " + hireCost, this.colors.success);
    hireButton.on("pointerdown", () => {
      this.hireDeveloper(hireCost);
      this.createButtonClickEffect(hireButton);
    });

    const fireButton = this.createModernButton(x + 100, y + 180, 180, 50, "Demitir", this.colors.danger);
    fireButton.on("pointerdown", () => {
      this.fireDeveloper();
      this.createButtonClickEffect(fireButton);
    });
  }

  createModernButton(x, y, width, height, text, color) {
    const button = this.add.rectangle(x, y, width, height, color);
    button.setStrokeStyle(2, 0xffffff, 0.3);
    button.setInteractive();

    const buttonText = this.add.text(x, y, text, {
      fontSize: "14px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#ffffff"
    }).setOrigin(0.5);

    button.on("pointerover", () => {
      this.tweens.add({
        targets: button,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 150,
        ease: 'Power2'
      });
    });

    button.on("pointerout", () => {
      this.tweens.add({
        targets: button,
        scaleX: 1,
        scaleY: 1,
        duration: 150,
        ease: 'Power2'
      });
    });

    return button;
  }

  createButtonClickEffect(button) {
    this.tweens.add({
      targets: button,
      scaleX: 0.95,
      scaleY: 0.95,
      duration: 100,
      yoyo: true,
      ease: 'Power2'
    });
  }

  createLanguagePanel() {
    const panelWidth = 300;
    const panelHeight = 350;
    const x = this.cameras.main.width - 180;
    const y = 200;

    const panelBg = this.add.graphics();
    panelBg.fillGradientStyle(this.colors.dark, this.colors.dark, this.colors.darkGray, this.colors.darkGray);
    panelBg.fillRoundedRect(x - panelWidth/2, y - panelHeight/2, panelWidth, panelHeight, 16);
    panelBg.lineStyle(2, this.colors.primary, 0.8);
    panelBg.strokeRoundedRect(x - panelWidth/2, y - panelHeight/2, panelWidth, panelHeight, 16);

    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.3);
    shadow.fillRoundedRect(x - panelWidth/2 + 4, y - panelHeight/2 + 4, panelWidth, panelHeight, 16);

    const title = this.add.text(x, y - 160, "💻 LINGUAGENS", {
      fontSize: "20px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#00d4ff",
      stroke: "#000000",
      strokeThickness: 1
    }).setOrigin(0.5);

    this.uiElements.languageList = this.add.text(x - 130, y - 120, "", {
      fontSize: "13px",
      fontFamily: "Inter",
      wordWrap: { width: 260 },
      lineSpacing: 6
    });

    this.createLanguageButtons(x, y - 100);
  }

  createLanguageButtons(x, startY) {
    const languages = Object.keys(this.languages);
    const buttonHeight = 30;
    const buttonWidth = 250;

    languages.forEach((langName, index) => {
      const y = startY + index * buttonHeight;
      const lang = this.languages[langName];
      
      const button = this.add.graphics();
      const isUnlocked = lang.unlocked;
      const isCurrent = langName === this.currentLanguage;
      
      let fillColor = isUnlocked ? (isCurrent ? this.colors.primary : this.colors.darkGray) : 0x1e293b;
      let textColor = isUnlocked ? "#ffffff" : "#64748b";
      
      if (isCurrent) {
        button.fillGradientStyle(this.colors.primary, this.colors.primary, this.colors.secondary, this.colors.secondary);
      } else {
        button.fillStyle(fillColor);
      }
      
      button.fillRoundedRect(x - buttonWidth/2, y - 12, buttonWidth, 24, 8);
      
      if (isUnlocked) {
        button.lineStyle(1, this.colors.primary, 0.5);
        button.strokeRoundedRect(x - buttonWidth/2, y - 12, buttonWidth, 24, 8);
      }

      const buttonText = this.add.text(x, y, `${lang.icon} ${langName}${isUnlocked ? (isCurrent ? " ⭐" : "") : ` ($${lang.cost})`}`, {
        fontSize: "12px",
        fontFamily: "Inter",
        fontWeight: isCurrent ? "600" : "400",
        color: textColor
      }).setOrigin(0.5);

      const buttonContainer = this.add.container(x, y, [button, buttonText]);
      
      if (isUnlocked) {
        buttonContainer.setInteractive(new Phaser.Geom.Rectangle(-buttonWidth/2, -12, buttonWidth, 24), Phaser.Geom.Rectangle.Contains);
        
        buttonContainer.on("pointerdown", () => {
          this.unlockLanguage(langName);
          this.createButtonClickEffect(buttonContainer);
        });

        buttonContainer.on("pointerover", () => {
          if (!isCurrent) {
            this.tweens.add({
              targets: buttonContainer,
              scaleX: 1.02,
              scaleY: 1.02,
              duration: 150
            });
          }
        });

        buttonContainer.on("pointerout", () => {
          if (!isCurrent) {
            this.tweens.add({
              targets: buttonContainer,
              scaleX: 1,
              scaleY: 1,
              duration: 150
            });
          }
        });
      }
    });
  }

  createProjectPanel() {
    const panelWidth = this.cameras.main.width - 100;
    const panelHeight = 170;
    const x = this.cameras.main.width / 2;
    const y = this.cameras.main.height - 100;

    const panelBg = this.add.graphics();
    panelBg.fillGradientStyle(this.colors.dark, this.colors.dark, this.colors.darkGray, this.colors.darkGray);
    panelBg.fillRoundedRect(x - panelWidth/2, y - panelHeight/2, panelWidth, panelHeight, 16);
    panelBg.lineStyle(2, this.colors.primary, 0.8);
    panelBg.strokeRoundedRect(x - panelWidth/2, y - panelHeight/2, panelWidth, panelHeight, 16);

    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.3);
    shadow.fillRoundedRect(x - panelWidth/2 + 4, y - panelHeight/2 + 4, panelWidth, panelHeight, 16);

    const title = this.add.text(x, y - 50, "📋 PROJETOS ATIVOS", {
      fontSize: "18px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#00d4ff",
      stroke: "#000000",
      strokeThickness: 1
    }).setOrigin(0.5);

    this.uiElements.projectContainer = this.add.container(x, y + 30 );
  }

  createActionButtons() {
    const x = 150;
    const startY = 425;
    const spacing = 60; 

    console.log("Criando botões de ação em:", x, startY);

    const buttons = [
      { text: "🏢 Upgrade Escritório", color: this.colors.success, action: () => this.upgradeOffice() },
      { text: "🎓 Treinar Desenvolvedor", color: this.colors.warning, action: () => this.openTrainModal() },
      { text: "🔄 Evoluir Linguagem", color: this.colors.secondary, action: () => this.openLanguageModal() }
    ];

    buttons.forEach((buttonData, index) => {
      const y = startY + index * spacing;
      console.log("Criando botão:", buttonData.text, "em:", x, y);
      const button = this.createModernButton(x, y, 180, 50, buttonData.text, buttonData.color);
      button.on("pointerdown", () => {
        buttonData.action();
        this.createButtonClickEffect(button);
      });
    });
  }

  createParticleEffects() {
    const graphics = this.add.graphics();
    graphics.fillStyle(this.colors.primary);
    graphics.fillCircle(2, 2, 2);
    graphics.generateTexture('particle', 4, 4);
    graphics.destroy();

    this.moneyParticles = this.add.particles(0, 0, 'particle', {
      scale: { start: 0.5, end: 0 },
      speed: { min: 50, max: 100 },
      lifespan: 1000,
      quantity: 0,
      alpha: { start: 1, end: 0 }
    });
  }

  hireDeveloper(hireCost) {
    if (this.money >= hireCost && this.developers.length < this.maxDevelopers) {
      this.money -= hireCost;

      const specialties = ["Frontend", "Backend", "Full Stack"];
      const specialty = specialties[Math.floor(Math.random() * specialties.length)];

      const developer = {
        id: Date.now(),
        name: this.generateDeveloperName(),
        specialty: specialty,
        level: "Junior",
        experience: 0,
        productivity: 1,
        salary: 50,
        hiredAt: Date.now(),
        trainingCount: 0
      };

      this.developers.push(developer);
      
      this.updateUI();
    }
  }


  generateDeveloperName() {
    const names = [
      "Ana", "Bruno", "Carlos", "Diana", "Eduardo", "Fernanda", 
      "Gabriel", "Helena", "Igor", "Julia", "Lucas", "Mariana",
      "Nicolas", "Olivia", "Pedro", "Rafaela", "Samuel", "Tatiana"
    ];
    return names[Math.floor(Math.random() * names.length)];
  }

  upgradeOffice() {
    const cost = 500;
    if (this.money >= cost) {
      this.money -= cost;
      this.maxDevelopers += 5;
      this.reputation += 10;
      this.updateUI();
    }
  }

  trainDevelopers() {
    this.openTrainModal();
  }

  gameLoop() {
    let totalProductivity = 0;
    let totalSalaries = 0;

    this.developers.forEach((dev) => {
      const baseProductivity = dev.productivity * this.getLanguageMultiplier(this.currentLanguage);
      totalProductivity += baseProductivity;
      totalSalaries += dev.salary;
    });

    this.money += totalProductivity;
    this.experience += totalProductivity * 0.1;

    if (this.time.now % 20000 < 2000) {
      this.money -= totalSalaries;
      if (this.money < 0) {
        this.money = 0;
        this.fireDevelopers();
      }
    }

    if (Math.random() < 0.3 && this.activeProjects.length < 3) {
      this.generateProject();
    }

    this.processProjects();

    this.ensureAtLeastOneProject();

    this.updateUI();
  }

  fireDeveloper() {
    if (this.developers.length > 0) {
      const devToFire = this.developers[this.developers.length - 1];
      this.developers.pop();
      this.reputation -= 5;
      this.updateUI();
    }
  }

  fireDevelopers() {
    if (this.developers.length > 0) {
      const devToFire = this.developers[0];
      this.developers.splice(0, 1);
      this.reputation -= 5;
    }
  }

  generateProject() {
    const projects = [
      { name: "Website E-commerce", difficulty: 1, reward: 300, time: 10, icon: "🛒" },
      { name: "App Mobile", difficulty: 2, reward: 600, time: 15, icon: "📱" },
      { name: "Sistema ERP", difficulty: 3, reward: 1200, time: 25, icon: "🏢" },
      { name: "API REST", difficulty: 1, reward: 200, time: 8, icon: "🔌" },
      { name: "Dashboard Analytics", difficulty: 2, reward: 500, time: 12, icon: "📊" },
    ];

    const project = projects[Math.floor(Math.random() * projects.length)];
    project.id = Date.now();
    project.progress = 0;
    project.maxProgress = project.time;

    this.activeProjects.push(project);
  }

  processProjects() {
    this.activeProjects.forEach((project) => {
      if (project.progress < project.maxProgress) {
        const teamProductivity = this.developers.length * 0.5;
        project.progress += teamProductivity;

        if (project.progress >= project.maxProgress) {
          this.completeProject(project);
        }
      }
    });
  }

  completeProject(project) {
    this.money += project.reward;
    this.reputation += project.difficulty * 5;
    this.completedProjects++;

    const index = this.activeProjects.indexOf(project);
    this.activeProjects.splice(index, 1);
    this.ensureAtLeastOneProject();
  }

  unlockLanguage(languageName) {
    const lang = this.languages[languageName];
    if (!lang.unlocked && this.money >= lang.cost) {
      this.money -= lang.cost;
      lang.unlocked = true;
      this.currentLanguage = languageName;
      this.updateUI();
    } else if (lang.unlocked) {
      this.currentLanguage = languageName;
      this.updateUI();
    }
  }

  // -------- Evolução de Linguagem (Modal) --------
  getLanguageMultiplier(languageName) {
    const base = this.languages[languageName].multiplier;
    const level = this.languageLevels[languageName] || 0;
    return base * (1 + 0.1 * level) * this.globalPrestigeMultiplier;
  }

  getLanguageEvolveRequirements(languageName) {
    const level = this.languageLevels[languageName] || 0;

    const factor = Math.pow(this.languageEvolveScale, level);
    const tierIndex = this.languageOrder.indexOf(languageName); 
    const tierFactor = 1 + tierIndex * 0.6; 
    const prestigeFactor = Math.pow(1.5, this.languageSwitches); 
    const total = factor * tierFactor * prestigeFactor;
    return {
      level,
      money: Math.round(this.languageEvolveBase.money * total),
      reputation: Math.round(this.languageEvolveBase.reputation * total),
      experience: Math.round(this.languageEvolveBase.experience * total)
    };
  }

  canEvolveLanguage(languageName) {
    const req = this.getLanguageEvolveRequirements(languageName);
    return (
      this.money >= req.money &&
      this.reputation >= req.reputation &&
      this.experience >= req.experience
    );
  }

  evolveLanguage(languageName) {
    const req = this.getLanguageEvolveRequirements(languageName);
    if (!this.canEvolveLanguage(languageName)) return false;
    this.money -= req.money;
    this.languageLevels[languageName] = (this.languageLevels[languageName] || 0) + 1;
      this.updateUI();
    return true;
  }

  openLanguageModal() {
    if (this.uiElements.langModal) {
      this.closeLanguageModal();
    }

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const backdrop = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5)
      .setInteractive();

    const panelWidth = Math.min(520, width - 60);
    const panelHeight = 300;
    const panelX = width / 2;
    const panelY = height / 2;

    const panel = this.add.graphics();
    panel.fillStyle(this.colors.darkGray, 0.95);
    panel.fillRoundedRect(panelX - panelWidth / 2, panelY - panelHeight / 2, panelWidth, panelHeight, 16);
    panel.lineStyle(2, this.colors.primary, 0.8);
    panel.strokeRoundedRect(panelX - panelWidth / 2, panelY - panelHeight / 2, panelWidth, panelHeight, 16);

    const title = this.add.text(panelX, panelY - panelHeight / 2 + 24, `🔄 Evoluir ${this.currentLanguage}`, {
      fontSize: "18px",
      fontFamily: "Inter",
      fontWeight: "700",
      color: "#ffffff"
    }).setOrigin(0.5);

    const req = this.getLanguageEvolveRequirements(this.currentLanguage);
    const currentMult = this.getLanguageMultiplier(this.currentLanguage);
    const nextMult = (this.languages[this.currentLanguage].multiplier * (1 + 0.1 * (req.level + 1))) * this.globalPrestigeMultiplier;

    const leftX = panelX - panelWidth / 2 + 24;
    const topY = panelY - panelHeight / 2 + 60;

    const infoText = this.add.text(leftX, topY, `Nível atual: ${req.level}\nMultiplicador atual: x${currentMult.toFixed(2)}\nMultiplicador após evolução: x${nextMult.toFixed(2)}`, {
      fontSize: "14px",
      fontFamily: "Inter",
      color: "#e2e8f0",
      lineSpacing: 6
    }).setOrigin(0, 0);

    const reqTitle = this.add.text(leftX, topY + 80, "Requisitos para evoluir:", {
      fontSize: "14px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#93c5fd"
    }).setOrigin(0, 0);

    const reqList = this.add.text(leftX, topY + 104, `💰 Dinheiro: $${req.money}\n⭐ Reputação: ${req.reputation}\n📈 Experiência: ${req.experience}`, {
      fontSize: "14px",
      fontFamily: "Inter",
      color: "#ffffff",
      lineSpacing: 6
    }).setOrigin(0, 0);

    const btnY = panelY + panelHeight / 2 - 36;
    const evolveEnabled = this.canEvolveLanguage(this.currentLanguage);

    const evolveRect = this.add.rectangle(panelX - 160, btnY, 160, 40, evolveEnabled ? this.colors.success : 0x475569)
      .setStrokeStyle(2, 0xffffff, 0.3)
      .setInteractive();
    const evolveText = this.add.text(panelX - 160, btnY, evolveEnabled ? "Evoluir" : "Requisitos insuficientes", {
      fontSize: "14px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#ffffff"
    }).setOrigin(0.5);
    if (evolveEnabled) {
      evolveRect.on("pointerdown", () => {
        const ok = this.evolveLanguage(this.currentLanguage);
        if (ok) {
          this.closeLanguageModal();
          this.openLanguageModal();
        }
      });
    }

    const canSwitch = this.canSwitchLanguage();
    const switchCost = this.getLanguageSwitchCost();
    const switchLabel = canSwitch ? `Mudar p/ próxima\n$${switchCost}` : `Trocar bloqueado\nRequer nível ${this.languageSwitchThreshold}`;
    const switchRect = this.add.rectangle(panelX + 10, btnY, 160, 40, canSwitch ? this.colors.secondary : 0x475569)
      .setStrokeStyle(2, 0xffffff, 0.3)
      .setInteractive();
    const switchText = this.add.text(panelX + 10, btnY, switchLabel, {
      fontSize: "12px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#ffffff",
      align: "center"
    }).setOrigin(0.5);
    if (canSwitch) {
      switchRect.on("pointerdown", () => {
        const ok = this.switchToNextLanguage();
        if (ok) {
          this.closeLanguageModal();
          this.openLanguageModal();
        }
      });
    }

    const closeRect = this.add.rectangle(panelX + 170, btnY, 140, 40, this.colors.danger)
      .setStrokeStyle(2, 0xffffff, 0.3)
      .setInteractive();
    const closeText = this.add.text(panelX + 175, btnY, "Fechar", {
      fontSize: "14px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#ffffff"
    }).setOrigin(0.5);
    closeRect.on("pointerdown", () => this.closeLanguageModal());

    const container = this.add.container(0, 0, [backdrop, panel, title, infoText, reqTitle, reqList, evolveRect, evolveText, switchRect, switchText, closeRect, closeText]);
    container.setDepth(1000);
    this.uiElements.langModal = { container };
  }

  closeLanguageModal() {
    if (!this.uiElements.langModal) return;
    const { container } = this.uiElements.langModal;
    container.destroy(true);
    this.uiElements.langModal = null;
  }

  getNextLanguageName() {
    const idx = this.languageOrder.indexOf(this.currentLanguage);
    const nextIdx = (idx + 1) % this.languageOrder.length;
    return this.languageOrder[nextIdx];
  }

  getLanguageSwitchCost() {
    return Math.round(this.languageSwitchBaseCost * Math.pow(this.languageSwitchScale, this.languageSwitches));
  }

  canSwitchLanguage() {
    const currentLevel = this.languageLevels[this.currentLanguage] || 0;
    if (currentLevel < this.languageSwitchThreshold) return false;
    const cost = this.getLanguageSwitchCost();
    return this.money >= cost;
  }

  switchToNextLanguage() {
    if (!this.canSwitchLanguage()) return false;
    const cost = this.getLanguageSwitchCost();
    const next = this.getNextLanguageName();
    this.money -= cost;
    if (!this.languages[next].unlocked) this.languages[next].unlocked = true;
    this.currentLanguage = next;
    this.languageSwitches += 1;
    this.globalPrestigeMultiplier = parseFloat((this.globalPrestigeMultiplier * 1.25).toFixed(4));
    this.languageLevels[next] = this.languageLevels[next] || 0; 
    this.updateUI();
    return true;
  }

  // -------- Modal de Treino de Desenvolvedores --------
  getTrainingCostFor(dev) {
    const levelBase = dev.level === "Junior" ? 100 : dev.level === "Pleno" ? 200 : 400;
    const count = dev.trainingCount || 0;
    return Math.round(levelBase * (1 + 0.2 * count));
  }

  trainDeveloperOnce(devId) {
    const dev = this.developers.find(d => d.id === devId);
    if (!dev) return;
    if (dev.trainingCount === undefined) dev.trainingCount = 0;
    const cost = this.getTrainingCostFor(dev);
    if (this.money < cost) return;

    this.money -= cost;
    dev.trainingCount += 1;
    dev.experience += 15;
    dev.productivity *= 1.05;
    dev.salary = Math.round(dev.salary * 1.05);

    if (dev.experience >= 200 && dev.level === "Pleno") {
      dev.level = "Senior";
      dev.productivity *= 1.33; 
      dev.salary = Math.round(dev.salary * 1.2);
    } else if (dev.experience >= 100 && dev.level === "Junior") {
      dev.level = "Pleno";
      dev.productivity *= 1.25;
      dev.salary = Math.round(dev.salary * 1.15);
    }

    this.updateUI();
    if (this.uiElements.trainModal) {
      this.refreshTrainModalList();
    }
  }

  openTrainModal() {
    if (this.uiElements.trainModal) {
      this.closeTrainModal();
    }

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const backdrop = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5).setInteractive();

    const panelWidth = Math.min(700, width - 80);
    const panelHeight = Math.min(420, height - 120);
    const panelX = width / 2;
    const panelY = height / 2;

    const panel = this.add.graphics();
    panel.fillStyle(this.colors.darkGray, 0.95);
    panel.fillRoundedRect(panelX - panelWidth / 2, panelY - panelHeight / 2, panelWidth, panelHeight, 16);
    panel.lineStyle(2, this.colors.primary, 0.8);
    panel.strokeRoundedRect(panelX - panelWidth / 2, panelY - panelHeight / 2, panelWidth, panelHeight, 16);

    const title = this.add.text(panelX, panelY - panelHeight / 2 + 24, "🎓 Treinar Desenvolvedores", {
      fontSize: "18px",
      fontFamily: "Inter",
      fontWeight: "700",
      color: "#ffffff"
    }).setOrigin(0.5);

    const listX = panelX - panelWidth / 2 + 20;
    const listY = panelY - panelHeight / 2 + 60;
    const listWidth = panelWidth - 40;
    const listHeight = panelHeight - 110;

    const listMaskGfx = this.add.graphics();
    listMaskGfx.fillStyle(0xffffff);
    listMaskGfx.fillRect(listX, listY, listWidth, listHeight);

    const listContainer = this.add.container(0, 0);
    const mask = listMaskGfx.createGeometryMask();
    listContainer.setMask(mask);

    listContainer.y = 0;
    backdrop.on("wheel", (pointer, dx, dy) => {
      const minY = -(Math.max(0, (this.developers.length * 64) - listHeight));
      listContainer.y = Phaser.Math.Clamp(listContainer.y - dy, minY, 0);
    });

    const closeRect = this.add.rectangle(panelX + panelWidth / 2 - 70, panelY - panelHeight / 2 + 24, 120, 36, this.colors.danger)
      .setStrokeStyle(2, 0xffffff, 0.3)
      .setInteractive();
    const closeText = this.add.text(panelX + panelWidth / 2 - 70, panelY - panelHeight / 2 + 24, "Fechar", {
      fontSize: "14px",
      fontFamily: "Inter",
      fontWeight: "600",
      color: "#ffffff"
    }).setOrigin(0.5);
    closeRect.on("pointerdown", () => this.closeTrainModal());

    const container = this.add.container(0, 0, [backdrop, panel, title, listMaskGfx, listContainer, closeRect, closeText]);
    container.setDepth(1000);
    this.uiElements.trainModal = { container, listContainer, listX, listY, listWidth, listHeight, panelX, panelY };

    this.refreshTrainModalList();
  }

  refreshTrainModalList() {
    if (!this.uiElements.trainModal) return;
    const { listContainer, listX, listY, listWidth } = this.uiElements.trainModal;
    listContainer.removeAll(true);

    const rowHeight = 64;
    this.developers.forEach((dev, index) => {
      if (dev.trainingCount === undefined) dev.trainingCount = 0;
      const y = listY + index * rowHeight;

      const rowBg = this.add.graphics();
      rowBg.fillStyle(0x1e293b, 1);
      rowBg.fillRoundedRect(listX, y, listWidth, rowHeight - 8, 8);
      rowBg.lineStyle(1, this.colors.primary, 0.2);
      rowBg.strokeRoundedRect(listX, y, listWidth, rowHeight - 8, 8);

      const nameText = this.add.text(listX + 12, y + 10, `👨‍💻 ${dev.name} (${dev.specialty})`, {
        fontSize: "13px",
        fontFamily: "Inter",
        fontWeight: "600",
        color: "#ffffff"
      }).setOrigin(0, 0);

      const statsText = this.add.text(listX + 12, y + 32, `Nível: ${dev.level}  |  EXP: ${dev.experience}  |  Prod: ${dev.productivity.toFixed(2)}  |  Salário: $${dev.salary}`, {
        fontSize: "12px",
        fontFamily: "Inter",
        color: "#e2e8f0"
      }).setOrigin(0, 0);

      let nextHint = "";
      if (dev.level === "Junior") nextHint = "Próximo: Pleno aos 100 EXP";
      else if (dev.level === "Pleno") nextHint = "Próximo: Senior aos 200 EXP";
      else nextHint = "Nível máximo";
      const hintText = this.add.text(listX + listWidth - 300, y + 10, nextHint, {
        fontSize: "12px",
        fontFamily: "Inter",
        color: "#93c5fd"
      }).setOrigin(0, 0);

      const cost = this.getTrainingCostFor(dev);
      const enough = this.money >= cost;
      const trainRect = this.add.rectangle(listX + listWidth - 100, y + (rowHeight - 8) / 2, 90, 36, enough ? this.colors.success : 0x475569)
        .setStrokeStyle(2, 0xffffff, 0.3)
        .setInteractive();
      const trainText = this.add.text(listX + listWidth - 100, y + (rowHeight - 8) / 2, enough ? `Treinar\n$${cost}` : `Sem $\n$${cost}`, {
        fontSize: "11px",
        fontFamily: "Inter",
        fontWeight: "600",
        color: "#ffffff",
        align: "center",
        lineSpacing: 2
      }).setOrigin(0.5);
      if (enough) {
        trainRect.on("pointerdown", () => this.trainDeveloperOnce(dev.id));
      }

      listContainer.add([rowBg, nameText, statsText, hintText, trainRect, trainText]);
    });
  }

  closeTrainModal() {
    if (!this.uiElements.trainModal) return;
    const { container } = this.uiElements.trainModal;
    container.destroy(true);
    this.uiElements.trainModal = null;
  }

  updateUI() {
    const totalSalaries = this.developers.reduce((sum, dev) => sum + dev.salary, 0);

    this.animateStatUpdate(this.uiElements.moneyText, `$${Math.floor(this.money)}`);
    this.animateStatUpdate(this.uiElements.reputationText, `${this.reputation}`);
    this.animateStatUpdate(this.uiElements.experienceText, `${Math.floor(this.experience)}`);
    this.animateStatUpdate(this.uiElements.developersText, `${this.developers.length}/${this.maxDevelopers}`);
    this.animateStatUpdate(this.uiElements.projectsText, `${this.completedProjects}`);
    this.animateStatUpdate(this.uiElements.languageText, this.currentLanguage);
    this.animateStatUpdate(this.uiElements.salaryText, `$${totalSalaries}/ciclo`);

    let devListText = "";
    this.developers.forEach((dev) => {
      if (dev.trainingCount === undefined) dev.trainingCount = 0;
      const levelColor = dev.level === "Senior" ? "#10b981" : dev.level === "Pleno" ? "#f59e0b" : "#64748b";
      devListText += `👨‍💻 ${dev.name} (${dev.specialty})\n`;
      devListText += `   Nível: ${dev.level} | Produtividade: ${dev.productivity.toFixed(1)} | Salário: $${dev.salary}\n\n`;
    });
    
    if (this.developers.length === 0) {
      devListText = "Nenhum desenvolvedor contratado\nContrate desenvolvedores para começar!";
    }
    
    this.uiElements.developerList.setText(devListText);

    let langListText = "";
    Object.entries(this.languages).forEach(([name, lang]) => {
      const status = lang.unlocked ? "✅" : "🔒";
      const current = name === this.currentLanguage ? " ⭐" : "";
      if (!lang.unlocked) {
        langListText += `${status} ${lang.icon} ${name} ($${lang.cost})${current}\n`;
      } else {
        const lvl = this.languageLevels[name] || 0;
        const req = this.getLanguageEvolveRequirements(name);
        langListText += `${status} ${lang.icon} ${name}${current}  Lv ${lvl} → Próx: $${req.money} | ⭐ ${req.reputation} | 📈 ${req.experience}\n`;
      }
    });
    this.uiElements.languageList.setText(langListText);

    this.updateProjectDisplay();
  }

  animateStatUpdate(statElement, newValue) {
    if (statElement && statElement.valueText) {
      this.tweens.add({
        targets: statElement.valueText,
        scaleX: 1.1,
        scaleY: 1.1,
        duration: 100,
        yoyo: true,
        onComplete: () => {
          statElement.valueText.setText(newValue);
        }
      });
    }
  }

  createProgressBar(percentage) {
    const filled = Math.floor(percentage / 5);
    const empty = 20 - filled;
    return "█".repeat(filled) + "░".repeat(empty);
  }

  updateProjectDisplay() {
    if (this.uiElements.projectContainer) {
      this.uiElements.projectContainer.removeAll(true);
    }

    if (this.activeProjects.length === 0) {
      const noProjectsText = this.add.text(0, 0, "Nenhum projeto ativo\nAguarde novos projetos aparecerem...", {
        fontSize: "14px",
        fontFamily: "Inter",
        color: "#64748b",
        align: "center"
      }).setOrigin(0.5);
      this.uiElements.projectContainer.add(noProjectsText);
    } else {
      const cardWidth = 200;
      const cardHeight = 80;
      const spacing = 220;
      const startX = -(this.activeProjects.length - 1) * spacing / 2;

      this.activeProjects.forEach((project, index) => {
        const x = startX + index * spacing;
        
        const cardBg = this.add.graphics();
        cardBg.fillStyle(this.colors.darkGray, 0.8);
        cardBg.fillRoundedRect(x - cardWidth/2, -cardHeight/2, cardWidth, cardHeight, 12);
        cardBg.lineStyle(2, this.colors.primary, 0.5);
        cardBg.strokeRoundedRect(x - cardWidth/2, -cardHeight/2, cardWidth, cardHeight, 12);

        const projectName = this.add.text(x, -25, `${project.icon} ${project.name}`, {
          fontSize: "12px",
          fontFamily: "Inter",
          fontWeight: "600",
          color: "#ffffff",
          align: "center"
        }).setOrigin(0.5);

        const progress = (project.progress / project.maxProgress) * 100;
        const progressBarBg = this.add.graphics();
        progressBarBg.fillStyle(0x1e293b);
        progressBarBg.fillRoundedRect(x - 80, -5, 160, 10, 5);

        const progressBarFill = this.add.graphics();
        progressBarFill.fillStyle(this.colors.primary);
        progressBarFill.fillRoundedRect(x - 80, -5, (160 * progress) / 100, 10, 5);

        const progressText = this.add.text(x, 5, `${progress.toFixed(1)}%`, {
          fontSize: "10px",
          fontFamily: "Inter",
          color: "#ffffff",
          align: "center"
        }).setOrigin(0.5);

        const rewardText = this.add.text(x, 20, `$${project.reward}`, {
          fontSize: "11px",
          fontFamily: "Inter",
          fontWeight: "600",
          color: this.colors.success,
          align: "center"
        }).setOrigin(0.5);

        this.uiElements.projectContainer.add([
          cardBg,
          projectName,
          progressBarBg,
          progressBarFill,
          progressText,
          rewardText
        ]);
      });
    }
  }

  ensureAtLeastOneProject() {
    if (this.activeProjects.length === 0) {
      this.generateProject();
    }
  }
}