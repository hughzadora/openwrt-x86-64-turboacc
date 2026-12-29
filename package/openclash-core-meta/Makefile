include $(TOPDIR)/rules.mk

PKG_NAME:=openclash-core-meta
PKG_VERSION:=1.0.0
PKG_RELEASE:=1
PKG_SOURCE:=openclash-core-meta-$(PKG_VERSION).tar.gz
PKG_SOURCE_URL_FILE:=clash-linux-amd64-v1.tar.gz
PKG_SOURCE_SUBDIR:=openclash-core-meta-$(PKG_VERSION)
PKG_BUILD_DIR:=$(BUILD_DIR)/$(PKG_SOURCE_SUBDIR)

PKG_SOURCE_URL:=https://raw.githubusercontent.com/vernesong/OpenClash/10649bf295013b4d219276962ebb8a900678de6d/master/meta
PKG_HASH:=c5212b5915dc5946439f778187edce79ff9ae4b3ecee0b10a4db6eb73b542438
PKGARCH:=x86_64
PKG_LICENSE:=GPL-3.0-only
PKG_LICENSE_FILES:=LICENSE
PKG_MAINTAINER:=OpenWrt x86-64 TurboACC maintainers

RSTRIP:=:

include $(INCLUDE_DIR)/package.mk

define Package/openclash-core-meta
  SECTION:=net
  CATEGORY:=Network
  TITLE:=OpenClash Meta core for x86_64
  DEPENDS:=@TARGET_x86_64
endef

define Package/openclash-core-meta/description
  Pinned Meta (Mihomo) core for the x86_64 OpenClash package.
endef

define Build/Prepare
	mkdir -p $(PKG_BUILD_DIR)
	$(TAR) -xzf $(DL_DIR)/$(PKG_SOURCE) -C $(PKG_BUILD_DIR) clash
endef

Build/Configure:=
Build/Compile:=

# The upstream archive contains a prebuilt binary and no source tree.
define Package/openclash-core-meta/install
	$(INSTALL_DIR) $(1)/etc/openclash/core
	$(INSTALL_BIN) $(PKG_BUILD_DIR)/clash $(1)/etc/openclash/core/clash_meta
	$(INSTALL_DIR) $(1)/usr/share/licenses/$(PKG_NAME)
	$(INSTALL_DATA) $(CURDIR)/files/LICENSE $(1)/usr/share/licenses/$(PKG_NAME)/LICENSE
	$(INSTALL_DIR) $(1)/usr/share/$(PKG_NAME)
	$(INSTALL_DATA) $(CURDIR)/files/PROVENANCE $(1)/usr/share/$(PKG_NAME)/PROVENANCE
endef

$(eval $(call BuildPackage,openclash-core-meta))
