#!/bin/bash
# Install Signatron desktop entry for GNOME

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Install launcher script
echo "Instalando launcher..."
mkdir -p ~/.local/bin
cp "$SCRIPT_DIR/data/signatron-launcher.sh" ~/.local/bin/signatron-launcher
chmod +x ~/.local/bin/signatron-launcher

# Update launcher with correct path to docker-compose
sed -i "s|__SIGNATRON_DIR__|$SCRIPT_DIR|g" ~/.local/bin/signatron-launcher

# Install icon
echo "Instalando ícono..."
mkdir -p ~/.local/share/icons/hicolor/scalable/apps
cp "$SCRIPT_DIR/data/signatron.svg" ~/.local/share/icons/hicolor/scalable/apps/signatron.svg

# Update icon cache
gtk-update-icon-cache -f -t ~/.local/share/icons/hicolor 2>/dev/null || true

# Install desktop file
echo "Instalando archivo .desktop..."
mkdir -p ~/.local/share/applications
cp "$SCRIPT_DIR/data/signatron.desktop" ~/.local/share/applications/signatron.desktop
sed -i "s|__HOME__|$HOME|g" ~/.local/share/applications/signatron.desktop

# Update desktop database
update-desktop-database ~/.local/share/applications 2>/dev/null || true

echo ""
echo "✓ Signatron instalado correctamente"
echo ""
echo "Nota: Asegúrate de que ~/.local/bin esté en tu PATH."
echo "Si no lo está, añade esto a tu ~/.bashrc:"
echo '  export PATH="$HOME/.local/bin:$PATH"'
echo ""
echo "Busca 'Signatron' en el menú de aplicaciones de GNOME."
echo "El launcher iniciará Docker automáticamente si no está corriendo."
