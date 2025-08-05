// 간단한 HTTPS 서버 (openssl로 인증서 생성 후 사용)
const express = require('express');
const https = require('https');
const fs = require('fs');
const path = require('path');

const app = express();

app.use(express.static('public'));
app.use(express.json());

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/gps', (req, res) => {
    const { latitude, longitude, heading, accuracy, timestamp } = req.body;
    console.log('=== GPS 데이터 수신 ===');
    console.log(`위도: ${latitude}`);
    console.log(`경도: ${longitude}`);
    console.log(`방위각: ${heading}도`);
    console.log(`정확도: ${accuracy}m`);
    console.log('========================');
    
    res.json({ success: true, message: 'GPS 데이터 수신 완료' });
});

// HTTPS 서버 (인증서 파일이 있을 때만 실행)
if (fs.existsSync('server.key') && fs.existsSync('server.crt')) {
    const options = {
        key: fs.readFileSync('server.key'),
        cert: fs.readFileSync('server.crt')
    };
    
    https.createServer(options, app).listen(443, '0.0.0.0', () => {
        console.log('HTTPS 서버 실행: https://43.206.102.59');
    });
} else {
    console.log('HTTPS 인증서 파일이 없습니다.');
    console.log('다음 명령어로 생성하세요:');
    console.log('openssl req -x509 -newkey rsa:4096 -keyout server.key -out server.crt -days 365 -nodes');
}

// HTTP 서버
app.listen(3000, '0.0.0.0', () => {
    console.log('HTTP 서버 실행: http://43.206.102.59:3000');
});