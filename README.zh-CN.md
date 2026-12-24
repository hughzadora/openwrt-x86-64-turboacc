# OpenWrt x86-64 TurboACC

[![CI](https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/workflows/ci.yml)
[![最新版本](https://img.shields.io/github/v/release/hughzadora/openwrt-x86-64-turboacc)](https://github.com/hughzadora/openwrt-x86-64-turboacc/releases/latest)
[![OpenWrt 25.12](https://img.shields.io/badge/OpenWrt-25.12-0075A8)](https://openwrt.org/)
[![GPL-2.0-only](https://img.shields.io/badge/license-GPL--2.0--only-555)](LICENSE)

面向通用 x86-64 PC 和设备的 OpenWrt 25.12 stable 固件，集成 OpenClash、TurboACC、MaoFan、Tailscale Community、ttyd 和 UPnP。

[English](README.md) · [许可证](LICENSE) · [仓库索引](INDEX.md) · [安全说明](SECURITY.md)

## 目录

- [下载并安装](#下载并安装)
- [Proxmox VE](#proxmox-ve)
- [首次启动](#首次启动)
- [构建固件](#构建固件)
- [构建产物](#构建产物)
- [故障排查与恢复](#故障排查与恢复)
- [关于](#关于)
- [许可证](#许可证)
- [致谢](#致谢)

## 下载并安装

### 1. 选择镜像

从 [Releases 页面](https://github.com/hughzadora/openwrt-x86-64-turboacc/releases)的同一个版本下载文件，不要混用不同 Release 的文件。支持目标为通用 x86-64，但这不保证每台 PC 的网卡、存储控制器、固件或其他硬件都兼容。

| 启动方式                              | 整盘镜像                                                     | 启动光盘                                      |
| ------------------------------------- | ------------------------------------------------------------ | --------------------------------------------- |
| BIOS 或 [PVE 的 SeaBIOS](#proxmox-ve) | `stable-openwrt-x86-64-generic-squashfs-combined.img.gz`     | `stable-openwrt-x86-64-generic-image.iso`     |
| UEFI                                  | `stable-openwrt-x86-64-generic-squashfs-combined-efi.img.gz` | `stable-openwrt-x86-64-generic-image-efi.iso` |

`combined` 镜像需要写入整块磁盘。ISO 是可启动介质；本仓库没有为所有设备提供通用安装流程。不要把内核 `.bin`、软件包 `.apk` 或 manifest 当作完整整盘镜像写入。

### 2. 校验下载文件

把同一 Release 的文件和 `SHA256SUMS.txt` 放在一个目录中，在该目录校验：

```sh
sha256sum --check SHA256SUMS.txt
```

如果只想校验准备使用的镜像，也可以计算该文件摘要，再与 Release 校验文件里同名文件的值核对：

```sh
sha256sum stable-openwrt-x86-64-generic-squashfs-combined.img.gz
```

摘要匹配说明文件完整性通过，不代表设备硬件兼容或镜像一定能启动。

**使用虚拟机？** 跳过物理磁盘写入步骤，直接按 [Proxmox VE](#proxmox-ve) 操作。

### 3. 准备目标设备

写入前请依次完成：

1. 备份目标磁盘上的文件和配置。写入整盘镜像会替换该磁盘的分区表和全部内容。
2. 准备恢复介质，或保留一块确认可启动的旧系统磁盘。
3. 确认设备使用 BIOS 还是 UEFI 启动。
4. 如果担心选错盘，可以暂时断开其他磁盘。

### 4. 写入整盘镜像

Linux 下先按型号和容量列出磁盘，然后确认**整块目标磁盘**并卸载它的所有分区。下面的示例具有破坏性：只有在确认 `lsblk` 输出后，才能把 `/dev/sdX` 替换为实际目标盘。

```sh
lsblk -o NAME,SIZE,MODEL,TRAN,MOUNTPOINTS
gzip -dc stable-openwrt-x86-64-generic-squashfs-combined.img.gz | sudo dd of=/dev/sdX bs=16M status=progress conv=fsync
```

UEFI 设备使用文件名带 `-efi.img.gz` 的镜像。目标应是 `/dev/sdX` 或 `/dev/nvme0n1` 这样的整盘路径，不是 `/dev/sdX1` 或 `/dev/nvme0n1p1` 这样的分区路径。再次确认目标设备后再执行；`dd` 不会弹出确认提示。

### 5. 从 ISO 启动

使用镜像写入工具将 ISO 写到另一只 USB 设备，然后从机器固件启动菜单选择该 USB。请先确认 ISO 启动模式在实际设备上的行为，再决定是否写入内置磁盘。恢复路径可用之前不要覆盖旧磁盘。BIOS 选择不带 `efi` 的 ISO；UEFI 选择带 `-efi.iso` 的文件。

## Proxmox VE

使用 **BIOS 整盘镜像** 作为 QEMU 系统盘。保留 PVE 管理网桥原有配置，切勿在宿主机上执行物理写盘命令 `dd`。

```mermaid
flowchart LR
    A[校验 SHA-256] --> B[解压 RAW] --> C[导入磁盘] --> D[从 virtio0 启动]
```

**1.** 在 **创建虚拟机** 中选择不使用安装介质、SeaBIOS、2 核、1024 MiB 内存。跳过空白磁盘，暂不启动。添加两块 VirtIO 网卡，分别接入两个无物理上联、无 DHCP 服务的隔离网桥。只有一块 VirtIO 网卡也可以：客户机会作为 DHCP 客户端加入该网桥网络。

**2.** 将同一版本的 BIOS `.img.gz` 和 `SHA256SUMS.txt` 放到虚拟机所在节点的新目录，按上文在该目录校验镜像。校验不符就停止。在节点 Shell 中把 `101` 换成新虚拟机 ID，`local-lvm` 换成支持磁盘镜像的存储 ID。

```sh
disk=stable-openwrt-x86-64-generic-squashfs-combined.img
gzip -dk "$disk.gz" && qm disk import 101 "$PWD/$disk" local-lvm
```

**3.** 在 **硬件** 中双击刚导入的 **未使用的磁盘**，以 **VirtIO Block** 挂载为 `virtio0`。在 **选项 → 引导顺序** 中勾选该盘并移到首位。若 SeaBIOS 找不到启动盘，检查这两处设置及镜像版本。

**4.** 启动虚拟机，在 **控制台** 运行 `passwd` 设置密码，再用 `ip link` 和 `uci show network` 核对 MAC 地址与 PVE 网卡的对应关系。先从隔离 LAN 上的测试虚拟机访问 LuCI，排除网段和 DHCP 冲突后再接上联。

本地 QEMU 双 VirtIO 网卡启动 v0.1.0 的示例如下。LAN 地址为 `192.168.1.1/24`，WAN 使用 DHCP。实际端口顺序以控制台为准。

```mermaid
flowchart LR
    Client[测试虚拟机] --- LAN[隔离网桥] ---|eth0 LAN| Router[OpenWrt] ---|eth1 WAN| WAN[独立网桥]
    WAN -. 检查通过后 .-> Gateway[上联网络]
```

升级前备份可用的虚拟机。若路由异常，断开新虚拟机的网络，恢复备份及原网桥映射。详见 [PVE 磁盘导入说明](https://pve.proxmox.com/pve-docs/qm.1.html#cli_qm_disk_import)。

## 首次启动

网络模式取决于机器网口数量。有两个及以上网口时，第一个网口是独立 LAN（`192.168.1.1`），第二个是 DHCP WAN；用一台电脑直连 LAN 口并访问 `http://192.168.1.1/`。只有一个网口时（旁路由用法），设备作为 DHCP 客户端加入现有网络，LAN 的 DHCP 服务保持关闭，请从上级路由器租约表查找分配到的地址。若该网段已被现有网络使用，请断开上级网络并检查设备本地控制台。

默认用户名为 `root`，镜像不包含项目设置的 root 密码。OpenWrt 初次启动时可能允许本地控制台或 LuCI 无密码访问；请立即在控制台运行 `passwd` 或通过 LuCI 设置强密码，再使用 LAN 服务。不要让管理服务暴露到 WAN。

不要猜测机箱上哪个物理口是 LAN 或 WAN。端口顺序受 PC 网卡枚举影响，generic 目标无法预知设备厂商丝印。使用本地控制台，一次连接一个端口并观察链路和地址行为；确认多网卡各自角色后再贴标签。

官方软件源默认使用中科大镜像（`https://mirrors.ustc.edu.cn/openwrt/`），便于在中国大陆直接使用 `apk`。第三方 `small_package` 源没有镜像，保留原地址。要更换镜像，修改 `/etc/apk/repositories.d/distfeeds.list` 中的主机名。

镜像包含的服务仍需你自行检查：

- **LuCI：** 构建选择了中文语言包和 MaoFan 主题。两个及以上网口时独立 LAN 为 `192.168.1.1`；只有一个网口时使用上级网络分配的地址。
- **OpenClash：** 已安装，但不提供订阅、代理配置文件或用户配置。启用前先添加并检查自己的配置。
- **Tailscale：** 守护进程已启用，但节点尚未注册。启动后使用自己的 tailnet 授权。
- **ttyd：** 首次启动配置会尝试在 LAN 启用 ttyd，登录程序为 `/bin/login`。请先设置 root 密码。
- **UPnP：** 针对 LAN 侧网络以安全模式配置。先确认自己的网络是否需要开放 UPnP。
- **TurboACC：** 所选集成包含 Full Cone NAT 支持。依赖具体功能前，应在运行设备上确认软件包和内核模块状态。

## 构建固件

本节面向需要编译固件的开发者。普通用户无需安装 Bun、uv 或 Just，可以直接安装 Release 中的镜像。

### 主机构建环境

使用 Linux x86-64、支持大小写区分和符号链接的文件系统，并准备 Git、访问 `git.openwrt.org` 与 GitHub 的网络。建议预留约 80 GB 可用空间；完整构建可能耗时数小时。按 [OpenWrt 构建系统指南](https://openwrt.org/docs/guide-developer/toolchain/install-buildsystem)安装当前主机依赖。

Debian 或 Ubuntu 常见软件包名称如下：

```sh
sudo apt update
sudo apt install build-essential clang flex bison g++ gawk gcc-multilib g++-multilib gettext git libncurses-dev libssl-dev python3 python3-setuptools rsync swig unzip zlib1g-dev file wget curl
```

开发工具版本见 [`contracts/standard.json`](contracts/standard.json)。按官方说明安装 Bun 和 uv；下面通过 uv 运行固定版本的 Just。

### 编译步骤

```sh
git clone https://github.com/hughzadora/openwrt-x86-64-turboacc.git
cd openwrt-x86-64-turboacc
bun install --frozen-lockfile
uv tool run --from rust-just==1.60.0 just check
./scripts/build-firmware --channel stable --prepare-only
./scripts/build-firmware --channel stable
```

准备步骤会下载锁定的 OpenWrt 25.12.7 源码、准备 feeds 和集成软件包、写入配置种子并执行 `make defconfig`；它不会编译固件。完整命令会编译选定的软件包和镜像。默认并行任务数跟随主机 CPU 数量。若内存不足，可用 `./scripts/build-firmware --channel stable --jobs 4` 降低并行度，并根据主机资源调整数字。

维护中的产品配置位于 [`scripts/generate-config-seed.sh`](scripts/generate-config-seed.sh)。不要把生成目录中的 `build/upstream-stable/.config` 当作配置来源。源码锁和软件包来源见 [`patches/README.md`](patches/README.md)。

## 构建产物

构建脚本将产物收集到 Git 忽略目录 `build/out-stable/`：

- `stable-*-combined*.img.gz`：压缩整盘镜像。
- `stable-*-image*.iso`：BIOS 或 UEFI ISO 镜像。
- `stable-*-generic.manifest`：镜像中选择的软件包清单。
- `stable-*-kernel.bin`：只有内核，不是完整整盘镜像。
- `stable-luci-app-turboacc-*.apk`：单独收集的 TurboACC 软件包。
- `build-manifest.json`：记录仓库、OpenWrt、feeds、集成版本及产物名称。
- `SHA256SUMS.txt`：为收集的产物和 build manifest 生成的校验和。
- `build.log`：成功收集产物后的完整构建日志。

构建期间的日志为 `build/out-stable-build.log`；成功收集后会移动到 `build/out-stable/build.log`。检查 `build-manifest.json` 中的 `repo_sha` 是预期版本，再于 `build/out-stable/` 目录运行 `sha256sum --check SHA256SUMS.txt`。

## 故障排查与恢复

- **打不开 LuCI：** 用一台电脑直连 LAN 口，必要时给电脑设置同一网段的地址，再尝试 `http://192.168.1.1/`。检查网口链路灯和设备控制台。多网卡设备要逐个确认端口。
- **无法 root 登录：** 项目没有设置出厂密码，请在本地控制台设置。如果后来设置的密码丢失，请按对应 OpenWrt 版本的 failsafe 或密码重置流程操作。
- **构建依赖报错：** 按当前 OpenWrt 主机环境指南安装缺失包，然后重新执行准备步骤。
- **源码或 feed 下载失败：** 检查 DNS、代理以及到 `git.openwrt.org` 和 GitHub 的连接。构建使用固定版本，不应通过切换浮动分支来绕过下载问题。
- **TurboACC 软件包缺失：** 查看日志中最早出现的失败原因，并检查 `patches/turboacc/` 对应输入。不要从其他版本复制文件。
- **必需配置项缺失：** 检查 feed 安装、`scripts/generate-config-seed.sh` 和第一个 Kconfig 错误。
- **构建被终止或内存不足：** 减小 `--jobs` 数值，检查 swap 和磁盘空间，再使用相同锁定源码重试。
- **新镜像无法启动：** 确认 BIOS/UEFI 镜像选对且校验通过，检查本地控制台，然后恢复写入前保留的旧系统磁盘或恢复介质。

升级前备份配置和应用数据。OpenWrt x86 升级行为取决于现有磁盘布局和系统版本；请按实际设备查阅对应上游说明。不要假设写入镜像或执行 sysupgrade 会保留设置。新系统验证完成之前，请保留旧镜像、对应校验和及可用恢复路径。

构建和托管 CI 结果不证明设备已成功启动、联网、升级或回滚。上述流程必须在目标设备上实测。

## 关于

`x86/64` generic 构建包含 TCP BBR。查看 [OpenWrt 修订](patches/VERIFIED_COMMIT)、[集成来源](patches/README.md)和[发布溯源](docs/reference/versioning.md)。

## 许可证

本项目继承 OpenWrt 的 GPL-2.0-only 许可证，适用于仓库自有材料，详见 [LICENSE](LICENSE)。Vendored TurboACC、MaoFan 和其他第三方组件保留各自的上游许可证声明；根许可证不会修改其条款。

## 致谢

- [OpenWrt](https://github.com/openwrt/openwrt)：提供 stable 构建系统和官方 feeds。
- [kenzok8/small-package](https://github.com/kenzok8/small-package)：提供集成的 OpenClash 软件包。
- [mufeng05/turboacc](https://github.com/mufeng05/turboacc)：提供 TurboACC 软件包及内核/netfilter 补丁。
- [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan)：提供 MaoFan 主题。

准确的源码修订和所需声明维护在锁定输入及 `patches/` 中。
