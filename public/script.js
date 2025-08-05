class CameraGPSCollector {
    constructor() {
        this.currentHeading = null;
        this.isCollecting = false;
        this.stream = null;
        this.isPhotoTaken = false;
        this.isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
        this.isAndroid = /Android/i.test(navigator.userAgent);
        this.init();
    }

    init() {
        console.log('초기화 시작 - 기기:', this.isIOS ? 'iOS' : this.isAndroid ? 'Android' : 'Other');
        
        document.getElementById('startCameraBtn').addEventListener('click', () => {
            console.log('카메라 시작 버튼 클릭');
            this.startCamera();
        });
        
        document.getElementById('captureBtn').addEventListener('click', () => {
            console.log('촬영 버튼 클릭');
            if (this.isPhotoTaken) {
                this.retakePhoto();
            } else {
                this.capturePhotoAndGPS();
            }
        });
        
        this.initCompass();
        console.log('초기화 완료');
    }

    async startCamera() {
        console.log('카메라 시작 중...');
        
        try {
            const video = document.getElementById('cameraPreview');
            
            // 기존 스트림 정리
            if (this.stream) {
                this.stream.getTracks().forEach(track => track.stop());
            }
            
            // 단순한 카메라 요청
            let stream;
            
            try {
                // 후방 카메라 시도
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment' }
                });
                console.log('후방 카메라 성공');
            } catch (error) {
                console.log('후방 카메라 실패, 전방 카메라 시도');
                // 전방 카메라로 대체
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user' }
                });
                console.log('전방 카메라 성공');
            }
            
            // 스트림 연결
            video.srcObject = stream;
            this.stream = stream;
            
            // 비디오 표시 강제
            video.style.display = 'block';
            video.muted = true;
            video.playsInline = true;
            
            // 재생 시작
            await video.play();
            console.log('카메라 미리보기 시작');
            
            // 버튼 상태 변경
            document.getElementById('startCameraBtn').style.display = 'none';
            document.getElementById('captureBtn').classList.remove('hidden');
            
            // iOS 나침반 권한
            if (this.isIOS && typeof DeviceOrientationEvent.requestPermission === 'function') {
                try {
                    const permission = await DeviceOrientationEvent.requestPermission();
                    console.log('iOS 나침반 권한:', permission);
                } catch (error) {
                    console.log('iOS 나침반 권한 오류:', error);
                }
            }
            
        } catch (error) {
            console.error('카메라 오류:', error);
            let errorMsg = '카메라에 접근할 수 없습니다.\n';
            
            if (error.name === 'NotAllowedError') {
                errorMsg += '브라우저 설정에서 카메라 권한을 허용해주세요.';
            } else if (error.name === 'NotFoundError') {
                errorMsg += '카메라를 찾을 수 없습니다.';
            } else {
                errorMsg += error.message;
            }
            
            alert(errorMsg);
        }
    }

    initCompass() {
        if (window.DeviceOrientationEvent) {
            // 안드로이드/iOS 호환 나침반 처리
            const handleOrientation = (event) => {
                let heading = null;
                
                // iOS Safari
                if (event.webkitCompassHeading !== null && event.webkitCompassHeading !== undefined) {
                    heading = event.webkitCompassHeading;
                }
                // 안드로이드 Chrome
                else if (event.alpha !== null && event.alpha !== undefined) {
                    if (this.isIOS) {
                        heading = event.alpha;
                    } else {
                        // 안드로이드는 반대 방향
                        heading = 360 - event.alpha;
                    }
                }
                
                if (heading !== null) {
                    this.currentHeading = ((heading % 360) + 360) % 360;
                }
            };
            
            // 기본 방향 이벤트
            window.addEventListener('deviceorientation', handleOrientation);
            
            // 절대 방향 이벤트 (안드로이드 Chrome)
            window.addEventListener('deviceorientationabsolute', handleOrientation);
            
            console.log('나침반 센서 초기화 완료');
        } else {
            console.log('나침반 센서를 지원하지 않습니다.');
        }
    }

    async capturePhotoAndGPS() {
        if (this.isCollecting) return;
        
        this.isCollecting = true;
        this.showLoading(true);
        this.hideError();
        this.hideGPSData();
        
        try {
            console.log('사진 촬영 시작');
            this.capturePhoto();
            
            console.log('새로운 GPS 수집 시작');
            const gpsData = await this.getFreshGPS();
            
            console.log('GPS 수집 완료:', gpsData);
            this.displayGPSData(gpsData);
            await this.sendToServer(gpsData);
            
        } catch (error) {
            console.error('촬영 오류:', error);
            this.showError(error.message);
        } finally {
            this.isCollecting = false;
            this.showLoading(false);
        }
    }

    capturePhoto() {
        const video = document.getElementById('cameraPreview');
        const canvas = document.getElementById('photoCanvas');
        const photo = document.getElementById('capturedPhoto');
        
        // 안드로이드 호환성을 위한 캔버스 크기 설정
        const videoWidth = video.videoWidth || video.clientWidth || 640;
        const videoHeight = video.videoHeight || video.clientHeight || 480;
        
        canvas.width = videoWidth;
        canvas.height = videoHeight;
        
        console.log(`캔버스 크기: ${videoWidth}x${videoHeight}`);
        
        // 비디오 프레임을 캔버스에 그리기
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, videoWidth, videoHeight);
        
        // 캔버스를 이미지로 변환 (안드로이드 호환성을 위해 품질 조정)
        const photoDataURL = canvas.toDataURL('image/jpeg', 0.8);
        
        // 비디오 숨기고 사진만 표시
        video.style.display = 'none';
        photo.src = photoDataURL;
        photo.style.display = 'block';
        photo.classList.remove('hidden');
        
        this.isPhotoTaken = true;
        document.getElementById('captureBtn').textContent = '🔄 다시 촬영';
        
        console.log('사진 촬영 완료');
    }

    retakePhoto() {
        console.log('다시 촬영 시작');
        
        const video = document.getElementById('cameraPreview');
        const photo = document.getElementById('capturedPhoto');
        
        // 사진 숨기고 비디오 다시 표시
        photo.style.display = 'none';
        photo.classList.add('hidden');
        video.style.display = 'block';
        video.classList.remove('hidden');
        
        this.isPhotoTaken = false;
        document.getElementById('captureBtn').textContent = '📸 촬영하기';
        
        this.hideGPSData();
        this.hideError();
        
        console.log('카메라 미리보기 재시작');
    }

    getFreshGPS() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('이 기기는 GPS를 지원하지 않습니다.'));
                return;
            }

            const positions = [];
            let attempts = 0;
            const maxAttempts = 4;

            const getPosition = () => {
                // 매번 새로운 GPS 요청 (캐시 사용 안함)
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        attempts++;
                        positions.push(position);
                        console.log(`새 GPS ${attempts}/4: 위도 ${position.coords.latitude.toFixed(9)}, 경도 ${position.coords.longitude.toFixed(9)}, 정확도 ${position.coords.accuracy.toFixed(1)}m`);
                        
                        if (attempts >= maxAttempts) {
                            console.log('GPS 4회 측정 완료');
                            resolve(this.calculateAverage(positions));
                        } else {
                            // 1초 간격으로 새로운 GPS 요청
                            setTimeout(getPosition, 1000);
                        }
                    },
                    (error) => {
                        console.error('GPS 오류:', error);
                        let errorMsg = 'GPS 오류가 발생했습니다.';
                        
                        switch (error.code) {
                            case 1:
                                errorMsg = 'GPS 권한이 거부되었습니다. 브라우저에서 위치 권한을 허용해주세요.';
                                break;
                            case 2:
                                errorMsg = 'GPS 위치를 찾을 수 없습니다. 실외로 이동해주세요.';
                                break;
                            case 3:
                                errorMsg = 'GPS 응답 시간이 초과되었습니다.';
                                break;
                        }
                        
                        reject(new Error(errorMsg));
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 10000,
                        maximumAge: 0  // 캐시 사용 안함 - 항상 새로운 위치 요청
                    }
                );
            };

            console.log('새로운 GPS 4회 측정 시작');
            getPosition();
        });
    }

    calculateAverage(positions) {
        let totalLat = 0, totalLng = 0, totalHeading = 0;
        let headingCount = 0;
        let totalAccuracy = 0;

        // 단순 평균 계산
        positions.forEach(pos => {
            totalLat += pos.coords.latitude;
            totalLng += pos.coords.longitude;
            totalAccuracy += pos.coords.accuracy;
            
            if (pos.coords.heading !== null && pos.coords.heading !== undefined) {
                totalHeading += pos.coords.heading;
                headingCount++;
            }
        });

        let finalHeading = null;
        let headingSource = '측정 불가';
        
        if (headingCount > 0) {
            finalHeading = totalHeading / headingCount;
            headingSource = 'GPS';
        } else if (this.currentHeading !== null) {
            finalHeading = this.currentHeading;
            headingSource = '나침반';
        }

        // 평균 계산 후 소수점 9자리에서 반올림
        const avgLatitude = totalLat / positions.length;
        const avgLongitude = totalLng / positions.length;
        const avgAccuracy = totalAccuracy / positions.length;

        return {
            latitude: Math.round(avgLatitude * 1000000000) / 1000000000,  // 소수점 9자리 반올림
            longitude: Math.round(avgLongitude * 1000000000) / 1000000000,  // 소수점 9자리 반올림
            heading: finalHeading,
            accuracy: avgAccuracy,
            timestamp: Date.now(),
            deviceType: this.isIOS ? 'iOS' : this.isAndroid ? 'Android' : 'Other',
            headingSource: headingSource
        };
    }

    displayGPSData(data) {
        document.getElementById('latitude').textContent = data.latitude.toFixed(9);
        document.getElementById('longitude').textContent = data.longitude.toFixed(9);
        document.getElementById('heading').textContent = data.heading !== null ? 
            `${data.heading.toFixed(1)}° (${data.headingSource})` : '측정 불가';
        document.getElementById('accuracy').textContent = `±${data.accuracy.toFixed(1)}m`;
        document.getElementById('timestamp').textContent = new Date(data.timestamp).toLocaleString('ko-KR');
        
        document.getElementById('gpsData').classList.remove('hidden');
    }

    async sendToServer(data) {
        try {
            const response = await fetch('/api/gps', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                console.log('서버 전송 성공');
            }
        } catch (error) {
            console.error('서버 전송 실패:', error);
        }
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        const button = document.getElementById('captureBtn');
        
        if (show) {
            loading.classList.remove('hidden');
            button.disabled = true;
            button.textContent = 'GPS 수집 중...';
        } else {
            loading.classList.add('hidden');
            button.disabled = false;
            button.textContent = this.isPhotoTaken ? '🔄 다시 촬영' : '📸 촬영하기';
        }
    }

    showError(message) {
        document.getElementById('errorText').textContent = message;
        document.getElementById('errorMessage').classList.remove('hidden');
    }

    hideError() {
        document.getElementById('errorMessage').classList.add('hidden');
    }

    hideGPSData() {
        document.getElementById('gpsData').classList.add('hidden');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('GPS 카메라 수집기 시작');
    new CameraGPSCollector();
});

