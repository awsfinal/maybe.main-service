# EC2 서버 설정 가이드

## 🔒 EC2 보안그룹 설정

### 인바운드 규칙 추가:
```
1. HTTPS 트래픽 (GPS 필수)
   - 유형: HTTPS
   - 포트: 443
   - 소스: 0.0.0.0/0

2. HTTP 트래픽
   - 유형: HTTP
   - 포트: 80
   - 소스: 0.0.0.0/0

3. Custom TCP (개발용)
   - 유형: Custom TCP
   - 포트: 3000
   - 소스: 0.0.0.0/0

4. SSH 접속
   - 유형: SSH
   - 포트: 22
   - 소스: My IP
```

## 🚀 EC2에서 실행 방법

### 1. 파일 업로드
```bash
scp -i your-key.pem -r gps-web-app/ ec2-user@54.65.5.69:~/
```

### 2. EC2 접속 및 설정
```bash
ssh -i your-key.pem ec2-user@54.65.5.69

# Node.js 설치
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install node

# 프로젝트 실행
cd gps-web-app
npm install
sudo npm start  # 포트 443 사용시 sudo 필요
```

## 🌐 접속 주소
- HTTPS: https://54.65.5.69 (GPS 테스트용)
- HTTP: http://54.65.5.69:3000 (개발용)

## ⚠️ 문제 해결
- 접속 안될 시: `sudo netstat -tlnp | grep :80` 으로 포트 확인
- 방화벽 확인: `sudo ufw status`