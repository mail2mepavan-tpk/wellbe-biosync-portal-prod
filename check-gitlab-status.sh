#!/bin/bash

# GitLab Status Checker
echo "🔍 Checking GitLab Server Status..."
echo "=================================="

# Check Docker container status
export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
echo "📦 Container Status:"
docker ps --filter name=gitlab --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

echo ""
echo "🔄 Latest logs:"
docker logs gitlab --tail 5

echo ""
echo "🌐 Web Interface:"
echo "   • GitLab URL: http://localhost"
echo "   • HTTPS URL: https://localhost (after SSL setup)"

echo ""
echo "🔑 To get initial password (after startup completes):"
echo "   docker exec -it gitlab grep 'Password:' /etc/gitlab/initial_root_password"

echo ""
echo "📊 GitLab Health Status:"
curl -s http://localhost/-/health 2>/dev/null | grep -q "GitLab OK" && echo "✅ GitLab is running!" || echo "⏳ GitLab is still starting up..."