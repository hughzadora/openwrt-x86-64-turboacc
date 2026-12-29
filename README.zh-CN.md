# OpenWrt x86-64 TurboACC

[English](README.md) · 本中文版为非权威镜像；英文版是唯一权威来源。

[![Latest release](https://img.shields.io/github/v/release/hughzadora/openwrt-x86-64-turboacc)](https://github.com/hughzadora/openwrt-x86-64-turboacc/releases/latest)
[![OpenWrt 25.12](https://img.shields.io/badge/OpenWrt-25.12-0075A8)](https://openwrt.org/)
[![GPL-2.0-only](https://img.shields.io/badge/license-GPL--2.0--only-555)](LICENSE)

为通用 x86-64 PC 和设备定制的 OpenWrt 25.12 固件，直接从 OpenWrt 源码树的 `v25.12.7` 标签构建，并集成 OpenClash、TurboACC（fullcone NAT、shortcut-fe、BBR）、Bootstrap LuCI 主题、Tailscale Community、ttyd 和 UPnP。

本仓库**就是** OpenWrt 源码树，派生自 `openwrt/openwrt` 的 `openwrt-25.12` 分支，并固定在 `v25.12.7` 标签（提交 `9b2171e9c`）。本仓库只维护少量额外软件包、补丁和首次启动默认设置；其余内容均为上游 OpenWrt。

[项目规则](AGENTS.md) · [许可证](LICENSE)

## 目录

- [项目身份与归属](#项目身份与归属)
- [支持的功能与平台](#支持的功能与平台)
- [下载与安装](#下载与安装)
- [持续集成与发布](#持续集成与发布)
- [Proxmox VE](#proxmox-ve)
- [首次启动](#首次启动)
- [构建固件](#构建固件)
- [构建产物](#构建产物)
- [故障排查与恢复](#故障排查与恢复)
- [许可证](#许可证)
- [致谢](#致谢)

## 项目身份与归属

本仓库的定位是一个定制固件产品：面向通用 x86-64 的 OpenWrt 25.12 固定版本稳定构建。它基于上游 OpenWrt。上游 OpenWrt 仍是本源码树所派生的 Linux 操作系统和构建系统；本仓库维护的内容（额外软件包、fullcone/kernel 补丁、首次启动默认设置和本项目入口页）依据 GPL-2.0-only 单独许可，不会改变第三方组件的许可。

## 支持的功能与平台

- **平台：**通用 x86-64（BIOS 和 UEFI）。
- **虚拟化：**Proxmox VE 旁路由拓扑；一块 VirtIO LAN 上行网卡，通过上游 DHCP 获取地址。
- **软件包：**OpenClash（默认选入固定版本 Meta core）、TurboACC（fullcone NAT、shortcut-fe、BBR）、Bootstrap LuCI 主题、Tailscale Community、ttyd、UPnP（`miniupnpd-nftables`）和 QEMU Guest Agent（`qemu-ga`）。

## 下载与安装

### 1. 选择正确的镜像

从 [Releases 页面](https://github.com/hughzadora/openwrt-x86-64-turboacc/releases)的同一个发布条目下载文件；不要混用不同版本。支持的目标是通用 x86-64。这不代表所有 PC 的网卡、存储控制器、固件或其他硬件都受支持。

| 启动模式 | 整盘镜像 | 可启动介质 |
| --------- | ---------- | -------------- |
| BIOS 或使用 SeaBIOS 的 PVE | `...-squashfs-combined.img.gz` | `...-generic-image.iso` |
| UEFI | `...-squashfs-combined-efi.img.gz` | `...-generic-image-efi.iso` |

`combined` 镜像用于写入整块磁盘。ISO 是可启动介质；本仓库不提供适用于所有设备的通用安装流程。不要把内核 `.bin`、软件包 `.apk` 或清单文件当成完整磁盘镜像写入。

### 2. 校验下载文件

将发布文件放在同一个目录中，包括 `SHA256SUMS.txt`。在该目录验证清单中列出的所有文件：

```sh
sha256sum --check SHA256SUMS.txt
```

如果只想验证准备使用的镜像，请将本地计算出的摘要与发布校验文件中对应的文件名及摘要进行比较：

```sh
sha256sum openwrt-25.12.7-x86-64-generic-squashfs-combined.img.gz
```

摘要匹配表示文件完整性得到确认，但不能证明硬件兼容或能够成功启动。

## 持续集成与发布

对于拉取请求和推送到 `main` 的提交，GitHub Actions 仅运行补丁空白检查和本仓库维护的 shell 语法检查。固件由 Owner 使用 OpenWrt 构建系统和其本地 `.config` 构建；GitHub 托管的任务不会选择其他配置，也不会构建无关的 OpenWrt 目标。

经过测试的源码提交合并后，Owner 会发布对应的 `v*` 标签，并上传由该确切源码提交生成的固件镜像、manifest 和 `SHA256SUMS.txt`。发布文件由人工上传，因此发布的二进制文件就是实际构建并验证过的产物，而不是另一次托管环境中的重建。

**使用虚拟机？**跳过物理磁盘步骤，参阅 [Proxmox VE](#proxmox-ve)。

### 3. 准备目标设备

开始写入前：

1. 备份目标磁盘上的文件和配置。写入 combined 镜像会替换分区表及磁盘内容。
2. 准备恢复介质，或保留旧的、已知可用的系统磁盘。
3. 确认机器以 BIOS 还是 UEFI 模式启动。
4. 如果可能会把其他磁盘误认为目标盘，请先断开这些磁盘。

### 4. 写入 combined 整盘镜像

在 Linux 上，先按型号和容量列出磁盘，再确认**整块目标磁盘**。写入前卸载其分区。下面的示例会造成数据破坏：只有在检查 `lsblk` 输出并确认目标后，才替换 `/dev/sdX`。

```sh
lsblk -o NAME,SIZE,MODEL,TRAN,MOUNTPOINTS
gzip -dc openwrt-25.12.7-x86-64-generic-squashfs-combined.img.gz | sudo dd of=/dev/sdX bs=16M status=progress conv=fsync
```

UEFI 请使用文件名以 `-efi.img.gz` 结尾的镜像。目标应是 `/dev/sdX` 或 `/dev/nvme0n1` 这样的整块磁盘，而不是 `/dev/sdX1` 或 `/dev/nvme0n1p1` 这样的分区。按回车前再次核对目标；`dd` 不会要求确认。

### 5. 启动 ISO

使用镜像写入工具将 ISO 写入另一只 USB 设备。从固件启动菜单选择该 USB 设备，并在向内置磁盘写入前确认 OpenWrt 的 ISO 模式在你的硬件上如何工作。在确认恢复方案可用之前，保留原磁盘不变。BIOS 系统使用不带 `efi` 的 ISO；UEFI 系统使用 `-efi.iso` 文件。

## Proxmox VE

在 PVE 上创建通用 x86-64 虚拟机，配置一块 VirtIO 网卡并连接到可访问现有路由器 LAN 的网桥。首次启动的旁路由默认设置只将 `eth0` 保留在 `br-lan` 中，关闭 DHCP/RA/DHCPv6/NDP 服务，并将 `lan` 改为 DHCP 客户端。首次启动后，可通过自己的路由或 VLAN 设置连接下游网络；镜像不会创建第二个虚拟 LAN 网桥。

将 combined 镜像作为虚拟机磁盘，选择 SeaBIOS（或 UEFI 对应的 OVMF），然后启动。如果改用 ISO，SeaBIOS 选择不带 `efi` 的 ISO，OVMF 选择 `-efi.iso`。

```text
physical router LAN
        |
        +-- PVE bridge (vmbr0)
                  |
                  +-- VM eth0 / br-lan (DHCP client)
```

## 首次启动

全新安装时，旁路由默认设置会将 `br-lan` 配置为 `eth0` 上的 DHCP 客户端；地址由上游 DHCP 服务器分配。在路由器或 DHCP 服务器中查找该租约，然后通过 SSH 以 `root` 登录，或使用该地址打开 LuCI。在可信任 LAN 之外开放管理服务之前，请先设置 root 密码。

`package/base-files/files/etc/uci-defaults/` 中安装的默认设置仅在存在 new-network 标记时运行。这些设置会在 LAN 上启用 ttyd、将软件包源指向镜像站，并配置 LAN DHCP 客户端。旁路由默认设置会禁用 UPnP。升级时若保留现有网络配置，这些默认设置不会重新应用，因此不会覆盖你的配置。

## 构建固件

本仓库**就是** OpenWrt 源码树，从 `openwrt/openwrt` 的 `openwrt-25.12` 分支派生，并固定在 `v25.12.7` 标签（`9b2171e9c`）。构建没有包装脚本——你需要逐步使用传统的 OpenWrt 流程，并在 `make menuconfig` 中选择软件包。

主机构建依赖为 OpenWrt 标准依赖（`build-essential`、`clang`、`flex`、`bison`、`gawk`、`git`、`libncurses-dev`、`libssl-dev`、`python3-setuptools`、`rsync`、`swig`、`unzip`、`zlib1g-dev`），另需 `autoconf`、`automake` 和 `libtool`，因为重新整理过的 `libnftnl` 与 `nftables` 源码需要用它们重新生成构建文件。

```sh
git clone https://github.com/hughzadora/openwrt-x86-64-turboacc.git
cd openwrt-x86-64-turboacc

# 1. Third-party package feeds, pinned by feeds.conf.default.
./scripts/feeds update -a

# 2. Install the packages that live in feeds, not in this tree.
./scripts/feeds install -p luci luci-app-tailscale-community luci-app-ttyd luci-app-upnp
./scripts/feeds install -p packages tailscale ttyd miniupnpd-nftables qemu-ga
./scripts/feeds install -p small_package luci-app-openclash

# 3. Configure. This is where you choose the packages.
make menuconfig

# 4. Build.
make -j"$(nproc)"
```

`make menuconfig` 中的选择：

- **Target System：**`x86`，**Subtarget：**`64`（`x86_64`），**Target Profile：**`Generic`。
- **LuCI：**`luci` 集合、`luci-i18n-base-zh-cn`，以及所保留应用对应的每个 `luci-i18n-<app>-zh-cn`。缺少主题和翻译的 LuCI 并不完整。
- **应用：**`luci-app-openclash`（来自固定版本的 `small_package` feed）、`luci-app-turboacc`、`kmod-nft-fullcone`、`kmod-tcp-bbr`、`luci-app-tailscale-community`、`tailscale`、`luci-app-ttyd`、`ttyd`、`luci-app-upnp`、`miniupnpd-nftables`，以及用于 QEMU/PVE 虚拟机集成的 `qemu-ga`。x86/64 目标默认选入固定版本的 Meta `amd64-v1` core，路径为 `/etc/openclash/core/clash_meta`；用户仍可通过 LuCI 在线更新。软件包附带 GPL-3.0 许可证并记录上游源码版本。全新网络首次启动时会启用 `qemu-ga`；通信需要 QEMU guest agent 通道。在 Proxmox VE 中还需为虚拟机启用 Guest Agent 选项。

镜像输出到 `bin/targets/x86/64/`：

```
openwrt-25.12.7-x86-64-generic-squashfs-combined.img.gz
openwrt-25.12.7-x86-64-generic-squashfs-combined-efi.img.gz
openwrt-25.12.7-x86-64-generic-image.iso
openwrt-25.12.7-x86-64-generic-image-efi.iso
openwrt-25.12.7-x86-64-generic.manifest
```

运行 `make menuconfig` 后，仓库根目录会生成 `.config` 文件。该文件由 Owner 生成，**不会提交**到本仓库（它被 gitignore 忽略）。因此，将它作为已提交文件链接并不准确；本仓库维护路径的允许清单参见 [AGENTS.md](AGENTS.md)。

更新上游时，获取 `upstream/openwrt-25.12`，合并后根据 [AGENTS.md](AGENTS.md) 重新检查每组补丁，再进行构建。

## 构建产物

发布文件由 Owner 在本机从对应源码构建并验证，然后手动上传到对应 `v*` 标签的 GitHub Release：包括镜像和 `SHA256SUMS.txt`。GitHub Actions 仅运行仓库检查。manifest 列出镜像中实际打包的所有软件包，因此可以据此核实实际选择的内容。

## 故障排查与恢复

- **镜像无法启动：**确认 BIOS/UEFI 模式与镜像类型匹配，并确认写入的是整块磁盘（`/dev/sdX`），不是分区（`/dev/sdX1`）。
- **首次启动后没有网络：**全新安装的 LAN 会在 `eth0` 上作为 DHCP 客户端运行。检查上游路由器的租约表，并确认 PVE 网桥能够访问该 LAN。
- **恢复：**在能通过新镜像访问 LuCI/SSH 之前，保留旧磁盘或可启动 ISO。重新写入 combined 镜像会覆盖整块磁盘，包括分区表。
- **升级：**使用当前镜像支持的 OpenWrt sysupgrade 流程，并确认其备份规则会保留哪些文件。直接将 combined 镜像写入磁盘会替换分区表和磁盘内容，不会保留现有配置。升级前请导出配置备份并确认恢复路径。

构建或运行问题请提交 [issue](https://github.com/hughzadora/openwrt-x86-64-turboacc/issues)。一般 OpenWrt 帮助请参阅 [OpenWrt 文档](https://openwrt.org/docs/start)。

## 许可证

本仓库维护的内容：[GPL-2.0-only](LICENSE)。第三方组件：请参阅其上游各自的许可声明；本仓库不会重新许可这些组件。

## 致谢

- [OpenWrt Project](https://openwrt.org/) —— 本仓库派生自该上游 Linux 操作系统和构建系统；标签 `v25.12.7`，分支 `openwrt-25.12`。
- [LuCI](https://luci.openwrt.org/) —— 用于管理的 Web 界面框架。
- [OpenClash](https://github.com/vernesong/OpenClash) —— `luci-app-openclash`，从固定版本的第三方 `small_package` feed 安装（`feeds.conf.default` 固定到 `kenzok8/small-package.git`；本源码树未验证 OpenClash 直接上游地址）。
- TurboACC / shortcut-fe / fullcone NAT —— fullcone NAT、shortcut-fe 和 BBR 加速集成，包括 `target/linux/generic/hack-6.12/` 和 `pending-6.12/` 下的内核补丁。本源码树记录了来自 `llccd/netfilter-full-cone-nat` 的 `fullconenat`（提交 `74c5e6f3c7faaf33ece451697537c81781781c20`）和来自 `fullcone-nat-nftables/nft-fullcone.git` 的 `fullconenat-nft`。`luci-app-turboacc` 属于 Lean / ImmortalWrt 衍生项目（维护者 Tianling Shen，GPL-3.0-only）。本仓库未验证 `chenmozhijin/turboacc` 的直接来源链接，因此不在此列出。
- Bootstrap —— 由固定版本的 OpenWrt LuCI feed 提供的 LuCI 主题。
- [Tailscale Community edition](https://tailscale.com/) —— `luci-app-tailscale-community` 和 `tailscale`，从 OpenWrt 的 `luci` 与 `packages` feeds 安装。
- [ttyd](https://github.com/tsl0922/ttyd) —— 通过 LuCI 共享的 Web 终端。
- [miniupnpd](https://miniupnp.free.fr/) —— 通过 `miniupnpd-nftables` 和 `luci-app-upnp` 提供 UPnP 支持。

本仓库不存储个人机器数据、凭据或真实网络配置。发布文件是生成产物，不属于源码树。
