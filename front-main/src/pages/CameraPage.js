import React, { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function CameraPage() {
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentHeading, setCurrentHeading] = useState(null);
  const [gpsData, setGpsData] = useState(null); // GPS 데이터 state 추가

  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isAndroid = /Android/i.test(navigator.userAgent);

  useEffect(() => {
    startCamera();
    initCompass();
    return () => {
      stopCamera();
    };
  }, []);

  const initCompass = () => {
    if (window.DeviceOrientationEvent) {
      const handleOrientation = (event) => {
        let heading = null;
        
        if (event.webkitCompassHeading !== null && event.webkitCompassHeading !== undefined) {
          heading = event.webkitCompassHeading;
        } else if (event.alpha !== null && event.alpha !== undefined) {
          if (isIOS) {
            heading = event.alpha;
          } else {
            heading = 360 - event.alpha;
          }
        }
        
        if (heading !== null) {
          setCurrentHeading(((heading % 360) + 360) % 360);
        }
      };
      
      window.addEventListener('deviceorientation', handleOrientation);
      window.addEventListener('deviceorientationabsolute', handleOrientation);
      
      if (isIOS && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission();
      }
    }
  };

  const startCamera = async () => {
    try {
      setIsLoading(true);
      let mediaStream;
      
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'environment'
          },
          audio: false
        });
      } catch (err) {
        mediaStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user'
          },
          audio: false
        });
      }
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        setStream(mediaStream);
        setError(null);
      }
      setIsLoading(false);
    } catch (err) {
      console.error('카메라 접근 오류:', err);
      setError('카메라에 접근할 수 없습니다. 카메라 권한을 확인해주세요.');
      setIsLoading(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const getFreshGPS = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('이 기기는 GPS를 지원하지 않습니다.'));
        return;
      }

      const positions = [];
      let attempts = 0;
      const maxAttempts = 4;

      const getPosition = () => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            attempts++;
            positions.push(position);
            console.log(`GPS ${attempts}/4: ${position.coords.accuracy.toFixed(1)}m`);
            
            if (attempts >= maxAttempts) {
              resolve(calculateAverage(positions));
            } else {
              setTimeout(getPosition, 1000);
            }
          },
          (error) => {
            reject(new Error('GPS 오류가 발생했습니다.'));
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
          }
        );
      };

      getPosition();
    });
  };

  const calculateAverage = (positions) => {
    let totalLat = 0, totalLng = 0, totalHeading = 0;
    let headingCount = 0;
    let totalAccuracy = 0;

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
    } else if (currentHeading !== null) {
      finalHeading = currentHeading;
      headingSource = '나침반';
    }

    const avgLatitude = totalLat / positions.length;
    const avgLongitude = totalLng / positions.length;
    const avgAccuracy = totalAccuracy / positions.length;

    return {
      latitude: Math.round(avgLatitude * 1000000000) / 1000000000,
      longitude: Math.round(avgLongitude * 1000000000) / 1000000000,
      heading: finalHeading,
      accuracy: avgAccuracy,
      timestamp: Date.now(),
      deviceType: isIOS ? 'iOS' : isAndroid ? 'Android' : 'Other',
      headingSource: headingSource
    };
  };

  const sendToServer = async (data) => {
    try {
      const response = await fetch('http://localhost:3001/api/gps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      if (response.ok) {
        console.log('GPS 데이터 서버 전송 성공:', data);
      }
    } catch (error) {
      console.error('서버 전송 실패:', error);
    }
  };

  const handleCapture = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    
    try {
      console.log('GPS 데이터 수집 시작...');
      const gpsResult = await getFreshGPS();
      setGpsData(gpsResult); // GPS 데이터를 state에 저장
      await sendToServer(gpsResult);
      
      alert('사진이 촬영되었습니다! GPS 좌표가 서버에 저장되었습니다.');
      
    } catch (error) {
      console.error('촬영 오류:', error);
      alert('GPS 데이터 수집에 실패했습니다. 실외에서 다시 시도해주세요.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    navigate('/main');
  };

  const handleSettings = () => {
    navigate('/settings');
  };

  return (
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      overflow: 'hidden',
      backgroundColor: '#000'
    }}>
      {/* GPS 데이터 표시 */}
      {gpsData && (
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          right: '20px',
          background: 'rgba(0,0,0,0.8)',
          color: 'white',
          padding: '15px',
          borderRadius: '10px',
          fontSize: '16px',
          fontWeight: 'bold',
          zIndex: 10,
          textAlign: 'center'
        }}>
          <div style={{ marginBottom: '8px' }}>
            📍 위도: {gpsData.latitude.toFixed(9)}
          </div>
          <div style={{ marginBottom: '8px' }}>
            📍 경도: {gpsData.longitude.toFixed(9)}
          </div>
          <div style={{ marginBottom: '8px' }}>
            🧭 방위: {gpsData.heading !== null ? `${gpsData.heading.toFixed(1)}° (${gpsData.headingSource})` : '측정 불가'}
          </div>
          <div style={{ fontSize: '14px', opacity: 0.8 }}>
            정확도: ±{gpsData.accuracy.toFixed(1)}m
          </div>
        </div>
      )}

      {/* Camera View */}
      <div style={{
        flex: 1,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover'
          }}
        />

        <canvas
          ref={canvasRef}
          style={{ display: 'none' }}
        />

        {error && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'rgba(255,0,0,0.8)',
            color: 'white',
            padding: '20px',
            borderRadius: '10px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}
      </div>

      {/* Camera Controls Overlay */}
      <div style={{
        position: 'absolute',
        bottom: '120px',
        left: 0,
        right: 0,
        padding: '20px',
        background: 'linear-gradient(transparent, rgba(0,0,0,0.7))',
        color: 'white'
      }}>
        {/* Tip Message */}
        <div style={{
          textAlign: 'center',
          marginBottom: '20px',
          fontSize: '14px',
          opacity: 0.9
        }}>
          <span style={{ fontWeight: 'bold' }}>tip.</span> GPS 정확도를 위해 실외에서 촬영해주세요
        </div>

        {/* Control Buttons */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '60px',
          paddingHorizontal: '20px'
        }}>
          {/* Cancel Button */}
          <button 
            onClick={handleCancel}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '16px',
              cursor: 'pointer',
              padding: '10px',
              minWidth: '50px'
            }}
          >
            취소
          </button>

          {/* Capture Button */}
          <button 
            onClick={handleCapture}
            disabled={isLoading}
            style={{
              width: '70px',
              height: '70px',
              borderRadius: '50%',
              border: '4px solid white',
              backgroundColor: '#87CEEB',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '24px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.3)',
              opacity: isLoading ? 0.6 : 1
            }}
          >
            {isLoading ? '⏳' : '📸'}
          </button>

          {/* Settings Button */}
          <button 
            onClick={handleSettings}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '16px',
              cursor: 'pointer',
              padding: '10px',
              minWidth: '50px'
            }}
          >
            설정
          </button>
        </div>
      </div>

      {/* Navigation Bar */}
      <div className="nav-bar">
        <div 
          className="nav-item"
          onClick={() => navigate('/stamp')}
          style={{ cursor: 'pointer' }}
        >
          <div 
            className="nav-icon" 
            style={{ backgroundImage: 'url(/image/rubber-stamp.png)' }}
          ></div>
          <span>스탬프</span>
        </div>
        <div 
          className="nav-item active"
          style={{ cursor: 'pointer' }}
        >
          <div 
            className="nav-icon" 
            style={{ backgroundImage: 'url(/image/nav_camera.png)' }}
          ></div>
          <span>사진찍기</span>
        </div>
        <div 
          className="nav-item"
          onClick={() => navigate('/settings')}
          style={{ cursor: 'pointer' }}
        >
          <div 
            className="nav-icon" 
            style={{ backgroundImage: 'url(/image/settings.png)' }}
          ></div>
          <span>설정</span>
        </div>
      </div>
    </div>
  );
}

export default CameraPage;
