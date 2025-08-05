// 간단한 테스트 서버
const express = require('express');
const app = express();

app.get('/', (req, res) => {
    res.send(`
        <h1>서버 테스트</h1>
        <p>요청 IP: ${req.ip}</p>
        <p>요청 헤더: ${JSON.stringify(req.headers, null, 2)}</p>
        <p>서버 시간: ${new Date()}</p>
    `);
});

// 포트 3000으로 테스트
app.listen(3000, '0.0.0.0', () => {
    console.log('테스트 서버 실행: http://43.206.102.59:3000');
    console.log('로컬 테스트: http://localhost:3000');
});

// 포트 8080으로도 테스트
app.listen(8080, '0.0.0.0', () => {
    console.log('테스트 서버 실행: http://43.206.102.59:8080');
    console.log('로컬 테스트: http://localhost:8080');
});