//=============================================================================
// server.js
//=============================================================================
// 简单的Node.js Express服务器，用于处理游戏存档的HTTP接口

const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ALLOW_ORIGINS = (process.env.ALLOW_ORIGINS || '*').split(',').map(origin => origin.trim());

// 存档文件存储目录
const SAVE_DIR = path.join(__dirname, 'saves');

// 中间件
app.use((req, res, next) => {
    const origin = req.headers.origin;
    
    // 处理Access-Control-Allow-Origin
    if (ALLOW_ORIGINS.includes('*')) {
        // 允许所有来源
        res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (ALLOW_ORIGINS.includes(origin)) {
        // 允许特定来源
        res.setHeader('Access-Control-Allow-Origin', origin);
    }
    
    // 允许的请求方法
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    
    // 允许的请求头
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    
    // 处理OPTIONS请求
    if (req.method === 'OPTIONS') {
        return res.status(200).send();
    }
    
    next();
});
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));
app.use(bodyParser.json({ limit: '10mb' }));

// 确保存档目录存在
if (!fs.existsSync(SAVE_DIR)) {
    fs.mkdirSync(SAVE_DIR, { recursive: true });
}

/**
 * 获取存档文件路径
 * @param {string} slot - 存档ID
 * @returns {string} - 存档文件路径
 */
function getSaveFilePath(slot) {
    slot = Number(slot);
    if (isNaN(slot)) {
        throw new Error('Invalid slot number');
    }
    var name;
    if (slot < 0) {
        name = 'config.rpgsave';
    } else if (slot === 0) {
        name = 'global.rpgsave';
    } else {
        name = `file${slot}.rpgsave`;
    }
    return path.join(SAVE_DIR, name);
}

/**
 * 加载存档
 * GET /api/load?slot=1
 */
app.get('/api/load', (req, res) => {
    try {
        let { slot } = req.query;
        slot = Number(slot);

        if (isNaN(slot)) {
            return res.status(400).send();
        }

        const filePath = getSaveFilePath(slot);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).send();
        }
        
        const data = fs.readFileSync(filePath, { encoding: 'utf8' });
        
        console.log(`Loaded game: slot=${slot}`);
        res.status(200).send(data);
    } catch (error) {
        console.error('Load error:', error);
        res.status(500).send('Load failed');
    }
});

/**
 * 可用存档列表
 * GET /api/list
 */
app.get('/api/list', (req, res) => {
    try {
        
        // 获取用户的所有存档文件
        const slots = fs.readdirSync(SAVE_DIR)
            .filter(file => file.startsWith('file'))
            .map(file => file.replace('file', '').replace('.rpgsave', ''));
        
        res.status(200).send(':' + slots.join(':') + ':');
    } catch (error) {
        console.error('Load error:', error);
        res.status(500).send('Load failed');
    }
});

/**
 * 保存存档
 * POST /api/save
 * 参数: slot, jsdata
 */
app.post('/api/save', (req, res) => {
    try {
        let { slot, jsdata } = req.body;
        slot = Number(slot);

        const filePath = getSaveFilePath(slot);
        
        fs.writeFileSync(filePath, jsdata, { encoding: 'utf8' });
        
        console.log(`Saved game: slot=${slot}`);
        res.status(200).send('Save successful');
    } catch (error) {
        console.error('Save error:', error);
        res.status(500).send('Save failed');
    }
});

/**
 * 删除存档
 * POST /api/delete
 * 参数: slot
 */
app.post('/api/delete', (req, res) => {
    try {
        const { slot } = req.body;
        slot = Number(slot);

        if (slot <= 0) {
            return res.status(400).send('Invalid slot number');
        }
        
        const filePath = getSaveFilePath(slot);
        
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`Deleted game: savefileId=${slot}`);
        }
        
        res.status(200).send('Delete successful');
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).send('Delete failed');
    }
});

/**
 * 检查存档是否存在
 * GET /api/exists?slot=1
 */
app.get('/api/exists', (req, res) => {
    try {
        const { slot } = req.query;
        slot = Number(slot);

        if (slot <= 0) {
            return res.status(400).send('Invalid slot number');
        }
        
        const filePath = getSaveFilePath(slot);
        const exists = fs.existsSync(filePath);
        
        console.log(`Checked game existence: slot=${slot}, exists=${exists}`);
        res.status(200).send(exists ? 'true' : 'false');
    } catch (error) {
        console.error('Exists check error:', error);
        res.status(500).send('Check failed');
    }
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Save files directory: ${SAVE_DIR}`);
    console.log('API endpoints:');
    console.log('  POST   /api/save    - Save game data');
    console.log('  GET    /api/load    - Load game data');
    console.log('  POST   /api/delete  - Delete game data');
    console.log('  GET    /api/exists  - Check if save exists');
    console.log('  GET    /api/list    - List all saves for user');
});

// 运行服务器前需要安装依赖：npm install express body-parser
