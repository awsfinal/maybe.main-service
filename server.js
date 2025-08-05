const express = require('express');
const cors = require('cors');
// const https = require('https');
// const fs = require('fs');
const path = require('path');

const app = express();
const HTTP_PORT = process.env.PORT || 3001;
// const HTTPS_PORT = 443;

// 미들웨어 설정
app.use(cors()); // CORS 허용
app.use(express.json()); // JSON 파싱
app.use(express.static('public')); // 정적 파일 서빙

// 메인 페이지 라우트
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 사진 + GPS 데이터를 받는 API 엔드포인트
app.post('/api/capture', (req, res) => {
    try {
        const { photo, gps } = req.body;
        const { latitude, longitude, heading, accuracy, timestamp, deviceType } = gps;
        
        // 콘솔에 촬영 데이터 출력
        console.log('=== 사진 + GPS 데이터 수신 ===');
        console.log(`사진 크기: ${photo ? Math.round(photo.length / 1024) + 'KB' : '없음'}`);
        console.log(`위도: ${latitude}`);
        console.log(`경도: ${longitude}`);
        console.log(`방위각: ${heading ? heading + '도' : '측정 불가'}`);
        console.log(`오차 범위: ±${accuracy}m`);
        console.log(`기기: ${deviceType}`);
        console.log(`촬영 시간: ${new Date(timestamp).toLocaleString('ko-KR')}`);
        console.log('===============================');
        
        // JSON 응답 반환
        res.json({
            success: true,
            message: '사진과 GPS 데이터가 성공적으로 수신되었습니다.',
            receivedData: {
                photoSize: photo ? Math.round(photo.length / 1024) + 'KB' : '0KB',
                gps: { latitude, longitude, heading, accuracy, timestamp, deviceType }
            }
        });
        
    } catch (error) {
        console.error('촬영 데이터 처리 오류:', error);
        res.status(500).json({
            success: false,
            message: '서버에서 데이터 처리 중 오류가 발생했습니다.',
            error: error.message
        });
    }
});

// 기존 GPS API도 유지 (호환성)
app.post('/api/gps', (req, res) => {
    try {
        const { latitude, longitude, heading, accuracy, timestamp } = req.body;
        
        console.log('=== GPS 데이터 수신 ===');
        console.log(`위도: ${latitude}`);
        console.log(`경도: ${longitude}`);
        console.log(`방위각: ${heading}도`);
        console.log(`정확도: ${accuracy}m`);
        console.log(`수집 시간: ${new Date(timestamp).toLocaleString('ko-KR')}`);
        console.log('========================');
        
        res.json({
            success: true,
            message: 'GPS 데이터가 성공적으로 수신되었습니다.',
            receivedData: { latitude, longitude, heading, accuracy, timestamp }
        });
        
    } catch (error) {
        console.error('GPS 데이터 처리 오류:', error);
        res.status(500).json({
            success: false,
            message: '서버에서 데이터 처리 중 오류가 발생했습니다.',
            error: error.message
        });
    }
});

// HTTP 서버 시작
const server = app.listen(HTTP_PORT, '0.0.0.0', () => {
    const address = server.address();
    console.log(`HTTP 서버가 ${address.address}:${address.port}에서 실행 중입니다.`);
    console.log(`퍼블릭 접속: http://43.206.102.59:${HTTP_PORT}`);
    console.log(`로컬 접속: http://localhost:${HTTP_PORT}`);
    console.log('디버깅: netstat -tlnp | grep :' + HTTP_PORT + ' 명령어로 확인하세요.');
});

console.log('HTTPS는 현재 비활성화되어 있습니다.');
console.log('GPS 테스트를 위해서는 HTTPS가 필요하지만, HTTP로도 기본 기능은 테스트 가능합니다.');