const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const HTTP_PORT = process.env.PORT || 3000;

// 미들웨어 설정
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));

// 메인 페이지 라우트
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 사진 + GPS 메타데이터 API
app.post('/api/photo-gps', (req, res) => {
    try {
        const { photo, gps, metadata } = req.body;
        
        console.log('=== 사진 + GPS 메타데이터 수신 ===');
        console.log(`사진 크기: ${photo ? Math.round(photo.length / 1024) + 'KB' : '없음'}`);
        console.log(`위도: ${gps.latitude}`);
        console.log(`경도: ${gps.longitude}`);
        console.log(`방위각: ${gps.heading || '측정 불가'}`);
        console.log(`정확도: ±${gps.accuracy}m`);
        console.log(`촬영 시간: ${metadata.captureTime}`);
        console.log(`위치: ${metadata.location}`);
        console.log('=====================================');
        
        res.json({
            success: true,
            message: '사진과 GPS 메타데이터가 성공적으로 수신되었습니다.',
            data: { 
                photoSize: Math.round(photo.length / 1024) + 'KB', 
                gps, 
                metadata 
            }
        });
        
    } catch (error) {
        console.error('처리 오류:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 기존 GPS API (호환성)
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
    console.log(`ngrok 사용: ngrok http ${HTTP_PORT}`);
    console.log(`로컬 접속: http://localhost:${HTTP_PORT}`);
});
// 분리된 GPS 데이터 API
app.post('/api/separated-gps', (req, res) => {
    try {
        const { gpsExtracted, photoMetadata, photo, timestamp, deviceType } = req.body;
        
        console.log('=== 분리된 GPS 데이터 수신 ===');
        console.log('📍 GPS 직접 추출:');
        console.log(`  위도: ${gpsExtracted.latitude.toFixed(15)}`);
        console.log(`  경도: ${gpsExtracted.longitude.toFixed(15)}`);
        console.log(`  방위각: ${gpsExtracted.heading || '측정 불가'}`);
        console.log(`  정확도: ±${gpsExtracted.accuracy.toFixed(2)}m`);
        
        console.log('📸 사진 메타데이터:');
        console.log(`  위도: ${photoMetadata.latitude.toFixed(15)}`);
        console.log(`  경도: ${photoMetadata.longitude.toFixed(15)}`);
        console.log(`  방위각: ${photoMetadata.heading || '측정 불가'}`);
        console.log(`  정확도: ±${photoMetadata.accuracy.toFixed(2)}m`);
        
        console.log(`📱 기기: ${deviceType}`);
        console.log(`🕐 시간: ${new Date(timestamp).toLocaleString('ko-KR')}`);
        console.log(`📷 사진: ${photo ? Math.round(photo.length / 1024) + 'KB' : '없음'}`);
        console.log('=====================================');
        
        res.json({
            success: true,
            message: '분리된 GPS 데이터가 성공적으로 수신되었습니다.',
            data: { gpsExtracted, photoMetadata, deviceType, timestamp }
        });
        
    } catch (error) {
        console.error('분리된 GPS 데이터 처리 오류:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

