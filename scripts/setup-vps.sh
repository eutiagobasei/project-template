#!/bin/bash
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}VPS Setup Script${NC}"
echo "================================"

# Check if running as root
if [ "$EUID" -ne 0 ]; then
  echo -e "${RED}Please run as root${NC}"
  exit 1
fi

# Get project name
read -p "Project name (default: myapp): " PROJECT_NAME
PROJECT_NAME=${PROJECT_NAME:-myapp}

# Get domain
read -p "Domain (e.g., example.com): " DOMAIN
if [ -z "$DOMAIN" ]; then
  echo -e "${RED}Domain is required${NC}"
  exit 1
fi

# Get email for SSL
read -p "Email for SSL certificate: " EMAIL
if [ -z "$EMAIL" ]; then
  echo -e "${RED}Email is required for SSL${NC}"
  exit 1
fi

echo -e "\n${YELLOW}Installing dependencies...${NC}"

# Update system
apt-get update && apt-get upgrade -y

# Install Docker
if ! command -v docker &> /dev/null; then
  echo "Installing Docker..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable docker
  systemctl start docker
fi

# Install Docker Compose
if ! command -v docker-compose &> /dev/null; then
  echo "Installing Docker Compose..."
  apt-get install -y docker-compose-plugin
fi

# Install Certbot for SSL
if ! command -v certbot &> /dev/null; then
  echo "Installing Certbot..."
  apt-get install -y certbot
fi

# Install Git
apt-get install -y git

# Create project directory
echo -e "\n${YELLOW}Setting up project directory...${NC}"
mkdir -p /opt/$PROJECT_NAME
cd /opt/$PROJECT_NAME

# Clone repository (placeholder URL)
read -p "GitHub repository URL: " REPO_URL
if [ -n "$REPO_URL" ]; then
  git clone $REPO_URL .
fi

# Generate passwords
POSTGRES_PASSWORD=$(openssl rand -base64 32 | tr -dc 'a-zA-Z0-9' | head -c 32)
REDIS_PASSWORD=$(openssl rand -base64 32 | tr -dc 'a-zA-Z0-9' | head -c 32)
JWT_SECRET=$(openssl rand -base64 64 | tr -dc 'a-zA-Z0-9' | head -c 64)
MINIO_SECRET=$(openssl rand -base64 32 | tr -dc 'a-zA-Z0-9' | head -c 32)

# Create .env file
echo -e "\n${YELLOW}Creating environment file...${NC}"
cat > .env << EOF
PROJECT_NAME=$PROJECT_NAME
DOMAIN=$DOMAIN
POSTGRES_USER=postgres
POSTGRES_PASSWORD=$POSTGRES_PASSWORD
POSTGRES_DB=$PROJECT_NAME
REDIS_PASSWORD=$REDIS_PASSWORD
JWT_SECRET=$JWT_SECRET
JWT_EXPIRES_IN=7d
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=$MINIO_SECRET
MINIO_BUCKET=uploads
VITE_API_URL=https://$DOMAIN/api
EOF

echo -e "${GREEN}.env file created with secure passwords${NC}"

# Setup SSL certificate
echo -e "\n${YELLOW}Setting up SSL certificate...${NC}"
certbot certonly --standalone -d $DOMAIN -d www.$DOMAIN --email $EMAIL --agree-tos --non-interactive

# Setup auto-renewal cron job
(crontab -l 2>/dev/null; echo "0 0 1 * * certbot renew --quiet && docker compose -f /opt/$PROJECT_NAME/docker-compose.prod.yml restart nginx") | crontab -

# Setup firewall
echo -e "\n${YELLOW}Configuring firewall...${NC}"
if command -v ufw &> /dev/null; then
  ufw allow 22/tcp  # SSH
  ufw allow 80/tcp  # HTTP
  ufw allow 443/tcp # HTTPS
  ufw --force enable
fi

# Create systemd service for auto-start
echo -e "\n${YELLOW}Creating systemd service...${NC}"
cat > /etc/systemd/system/$PROJECT_NAME.service << EOF
[Unit]
Description=$PROJECT_NAME Docker Compose Application
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/$PROJECT_NAME
ExecStart=/usr/bin/docker compose -f docker-compose.prod.yml up -d
ExecStop=/usr/bin/docker compose -f docker-compose.prod.yml down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable $PROJECT_NAME

echo -e "\n${GREEN}Setup complete!${NC}"
echo "================================"
echo -e "Project directory: /opt/$PROJECT_NAME"
echo -e "Domain: $DOMAIN"
echo -e "\nNext steps:"
echo "1. Review .env file and update values if needed"
echo "2. Run: docker compose -f docker-compose.prod.yml up -d"
echo "3. Run migrations: docker compose exec api npx prisma migrate deploy"
echo -e "\n${YELLOW}Important: Save these passwords securely!${NC}"
echo "POSTGRES_PASSWORD=$POSTGRES_PASSWORD"
echo "REDIS_PASSWORD=$REDIS_PASSWORD"
echo "JWT_SECRET=$JWT_SECRET"
echo "MINIO_SECRET=$MINIO_SECRET"
