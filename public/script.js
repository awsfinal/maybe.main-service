class CameraGPSCollector {
    constructor() {
        this.currentHeading = null;
        this.isCollecting = false;
        this.stream = null;
        this.video = null;
        this.canvas = null;
        this.isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
        this.init();
    }

    init() {
        console.log('초기화 시작...');
        
        this.video = document.getElementById('cameraPreview');
        this.canvas = document.getElementById('photoCanvas');
        
        if (!this.video || !this.canvas) {
            console.error('HTML 엘리먼트를 찾을 수 없습니다.');
            return;
        }
        
        // 이벤트 리스너 등록
        const startBtn = document.getElementById('startCameraBtn');
        const captureBtn = document.getElementById('captureBtn');
        
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                console.log('카메라 시작 버튼 클릭');
                this.startCamera();
            });
        }
        
        if (captureBtn) {
            captureBtn.addEventListener('click', () => {
                console.log('촬영 버튼 클릭');
                this.capturePhotoAndGPS();
            });
        }
        
        // 나침반 센서 초기화
        this.initCompass();
        
        console.log('초기화 완료');
    }

    async startCamera() {
        console.log('카메라 시작 버튼 클릭됨');
        
        try {
            // 후방 카메라 시도
            console.log('후방 카메라 시도 중...');
            
            let stream = null;
            
            try {
                // 후방 카메라 요청
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment' }
                });
                console.log('후방 카메라 성공');
            } catch (backError) {
                console.log('후방 카메라 실패, 전방 카메라 시도...');
                // 전방 카메라로 대체
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'user' }
                });
                console.log('전방 카메라 성공');
            }
            
            // 비디오 엘리먼트에 스트림 연결
            this.video.srcObject = stream;
            this.stream = stream;
            
            // 비디오 재생 시작
            this.video.play();
            
            console.log('카메라 시작 완료');
            
            // 버튼 변경
            const startBtn = document.getElementById('startCameraBtn');
            const captureBtn = document.getElementById('captureBtn');
            
            if (startBtn) startBtn.style.display = 'none';
            if (captureBtn) captureBtn.style.display = 'inline-block';
            
            // iOS 나침반 권한 요청
            if (this.isIOS) {
                this.requestIOSCompassPermission();
            }
            
        } catch (error) {
            console.error('카메라 오류:', error);
            
            let errorMessage = '카메라에 접근할 수 없습니다. ';
            if (error.name === 'NotAllowedError') {
                errorMessage += '카메라 권한을 허용해주세요.';
            } else if (error.name === 'NotFoundError') {
                errorMessage += '카메라를 찾을 수 없습니다.';
            } else {
                errorMessage += error.message;
            }
            
            alert(errorMessage);
            console.error('카메라 시작 실패:', errorMessage);
        }
    }

    initCompass() {
        console.log('나침반 센서 초기화...');
        
        if (window.DeviceOrientationEvent) {
            // 기본 방향 이벤트
            window.addEventListener('deviceorientation', (event) => {
                this.handleOrientation(event, false);
            });
            
            // 절대 방향 이벤트
            window.addEventListener('deviceorientationabsolute', (event) => {
                this.handleOrientation(event, true);
            });
            
            console.log('나침반 이벤트 리스너 등록 완료');
        }
    }

    requestIOSCompassPermission() {
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
            DeviceOrientationEvent.requestPermission()
                .then(response => {
                    if (response === 'granted') {
                        console.log('iOS 나침반 권한 허용됨');
                    } else {
                        console.log('iOS 나침반 권한 거부됨');
                    }
                })
                .catch(error => {
                    console.log('iOS 나침반 권한 요청 오류:', error);
                });
        }
    }

    handleOrientation(event, isAbsolute) {
        let heading = null;
        
        if (isAbsolute && event.alpha !== null) {
            heading = event.alpha;
        } else if (event.webkitCompassHeading !== null) {
            heading = event.webkitCompassHeading;
        } else if (event.alpha !== null) {
            if (this.isIOS) {
                heading = event.alpha;
            } else {
                heading = 360 - event.alpha; // Android 보정
            }
        }
        
        if (heading !== null) {
            heading = ((heading % 360) + 360) % 360;
            this.currentHeading = Math.round(heading);
        }
    }

    async capturePhotoAndGPS() {
        if (this.isCollecting) return;
        
        this.isCollecting = true;
        this.showLoading(true);
        this.hideError();
        this.hideGPSData();
        
        try {
            console.log('사진 촬영 시작...');
            
            // 1. 사진 촬영
            this.capturePhoto();
            
            // 2. GPS 위치 수집
            console.log('GPS 위치 수집 시작...');
            const position = await this.getHighAccuracyPosition();
            
            // 3. 방위각 결정 (GPS heading 우선)
            let finalHeading = null;
            let headingSource = '측정 불가';
            
            if (position.coords.heading !== null && position.coords.heading !== undefined) {
                finalHeading = Math.round(position.coords.heading);
                headingSource = 'GPS';
                console.log('GPS heading 사용:', finalHeading);
            } else if (this.currentHeading !== null) {
                finalHeading = this.currentHeading;
                headingSource = '나침반';
                console.log('나침반 센서 사용:', finalHeading);
            }
            
            // 4. 데이터 구성
            const gpsData = {
                latitude: parseFloat(position.coords.latitude.toFixed(10)),
                longitude: parseFloat(position.coords.longitude.toFixed(10)),
                heading: finalHeading,
                accuracy: parseFloat(position.coords.accuracy.toFixed(1)),
                timestamp: Date.now(),
                deviceType: this.isIOS ? 'iOS' : 'Android',
                headingSource: headingSource
            };

            console.log('수집된 데이터:', gpsData);

            // 5. 화면에 표시
            this.displayGPSData(gpsData);
            
            // 6. 서버로 전송
            await this.sendGPSData(gpsData);
            
        } catch (error) {
            console.error('촬영 오류:', error);
            this.handleError(error);
        } finally {
            this.isCollecting = false;
            this.showLoading(false);
        }
    }

    capturePhoto() {
        try {
            const canvas = this.canvas;
            const context = canvas.getContext('2d');
            
            canvas.width = this.video.videoWidth || 640;
            canvas.height = this.video.videoHeight || 480;
            
            context.drawImage(this.video, 0, 0, canvas.width, canvas.height);
            
            const photoData = canvas.toDataURL('image/jpeg', 0.8);
            const capturedPhoto = document.getElementById('capturedPhoto');
            capturedPhoto.src = photoData;
            capturedPhoto.classList.remove('hidden');
            this.video.classList.add('hidden');
            
            console.log('사진 촬영 완료');
            
        } catch (error) {
            console.error('사진 촬영 오류:', error);
            throw new Error('사진 촬영에 실패했습니다.');
        }
    }

    getHighAccuracyPosition() {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('이 기기는 GPS를 지원하지 않습니다.'));
                return;
            }

            const options = {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            };

            let attempts = 0;
            const maxAttempts = 3; // 3번만 측정
            let bestPosition = null;
            let hasHeading = false;

            console.log('GPS 3번 측정 시작...');

            const tryGetPosition = () => {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        attempts++;
                        console.log(`GPS 측정 ${attempts}/3: 정확도 ${position.coords.accuracy.toFixed(1)}m`);
                        
                        // GPS heading 정보 확인
                        if (position.coords.heading !== null && position.coords.heading !== undefined) {
                            console.log(`✅ GPS 방위각: ${position.coords.heading.toFixed(1)}°`);
                            hasHeading = true;
                            bestPosition = position; // heading이 있으면 우선 선택
                        } else {
                            console.log('⚠️ GPS 방위각 없음');
                            // heading이 없어도 정확도가 좋으면 저장
                            if (!bestPosition || position.coords.accuracy < bestPosition.coords.accuracy) {
                                bestPosition = position;
                            }
                        }
                        
                        // 3번 측정 완료 또는 heading을 찾았으면 종료
                        if (attempts >= maxAttempts || hasHeading) {
                            // 방위각이 없으면 null로 설정
                            if (!hasHeading && bestPosition) {
                                bestPosition.coords.heading = null;
                            }
                            
                            console.log(`최종 GPS: 정확도 ${bestPosition.coords.accuracy.toFixed(1)}m, 방위각 ${bestPosition.coords.heading ? bestPosition.coords.heading.toFixed(1) + '°' : 'null'}`);
                            resolve(bestPosition);
                        } else {
                            // 2초 후 다음 측정
                            setTimeout(tryGetPosition, 2000);
                        }
                    },
                    (error) => {
                        console.error('GPS 오류:', error);
                        let errorMessage = '';
                        switch (error.code) {
                            case error.PERMISSION_DENIED:
                                errorMessage = 'GPS 권한이 거부되었습니다.';
                                break;
                            case error.POSITION_UNAVAILABLE:
                                errorMessage = 'GPS 위치를 찾을 수 없습니다.';
                                break;
                            case error.TIMEOUT:
                                errorMessage = 'GPS 응답 시간이 초과되었습니다.';
                                break;
                            default:
                                errorMessage = 'GPS 오류가 발생했습니다.';
                                break;
                        }
                        reject(new Error(errorMessage));
                    },
                    options
                );
            };

            tryGetPosition();
        });
    }

    displayGPSData(data) {
        document.getElementById('latitude').textContent = data.latitude.toFixed(10);
        document.getElementById('longitude').textContent = data.longitude.toFixed(10);
        
        if (data.heading !== null && data.heading !== undefined) {
            document.getElementById('heading').textContent = `${data.heading}° (${data.headingSource})`;
        } else {
            document.getElementById('heading').textContent = '측정 불가';
        }
        
        document.getElementById('accuracy').textContent = `±${data.accuracy}m`;
        document.getElementById('timestamp').textContent = new Date(data.timestamp).toLocaleString('ko-KR');
        
        this.showGPSData(true);
    }

    async sendGPSData(data) {
        try {
            const response = await fetch('/api/gps', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                const result = await response.json();
                console.log('서버 전송 성공:', result);
            }
            
        } catch (error) {
            console.error('서버 전송 실패:', error);
        }
    }

    handleError(error) {
        console.error('오류:', error);
        document.getElementById('errorText').textContent = error.message;
        this.showError(true);
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        const button = document.getElementById('captureBtn');
        
        if (show) {
            loading.classList.remove('hidden');
            button.disabled = true;
            button.textContent = '처리 중...';
        } else {
            loading.classList.add('hidden');
            button.disabled = false;
            button.textContent = '📸 촬영하기';
        }
    }

    showGPSData(show) {
        const gpsData = document.getElementById('gpsData');
        if (show) {
            gpsData.classList.remove('hidden');
        } else {
            gpsData.classList.add('hidden');
        }
    }

    hideGPSData() {
        this.showGPSData(false);
    }

    showError(show) {
        const errorMessage = document.getElementById('errorMessage');
        if (show) {
            errorMessage.classList.remove('hidden');
        } else {
            errorMessage.classList.add('hidden');
        }
    }

    hideError() {
        this.showError(false);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('카메라 GPS 수집기 시작');
    new CameraGPSCollector();
});