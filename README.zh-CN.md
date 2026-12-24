# OpenWrt x86-64 TurboACC

面向通用 x86-64 设备的 OpenWrt 25.12 stable 固件构建项目，集成 OpenClash、TurboACC、MaoFan、Tailscale Community、ttyd 和 UPnP。本仓库维护构建契约与经过审查的集成输入；上游源码和生成的构建目录不纳入版本控制。

[English](README.md) · [GPL-2.0](LICENSE) · [仓库索引](INDEX.md) · [安全说明](SECURITY.md)

## 目录

- [固件内容](#固件内容)
- [环境要求](#环境要求)
- [快速开始](#快速开始)
- [构建产物与发布](#构建产物与发布)
- [开发](#开发)
- [关于](#关于)
- [许可证](#许可证)
- [致谢](#致谢)

## 固件内容

支持目标为 OpenWrt 25.12 stable、x86/64、generic profile。固件包含 OpenClash、支持 Full Cone NAT 的 TurboACC、TCP BBR 内核模块、作为 LuCI 默认主题的 MaoFan、Tailscale 及其 LuCI Community 应用、ttyd 及其 LuCI 应用，以及 nftables UPnP 守护进程和 LuCI 应用。ttyd 与 UPnP 面向 LAN 配置。Tailscale 不会自动注册节点；启动后需自行授权。OpenClash 需要用户提供配置。不会开放 WAN 管理端口。

OpenWrt 源码和官方 feeds 由构建契约锁定。OpenClash 与 MaoFan 输入单独固定版本。TurboACC 集成内容位于 `patches/`。设备兼容性、存储布局、网卡支持和升级行为取决于实际硬件。写入固件前请准备恢复路径。

## 环境要求

- Linux x86-64，以及 [OpenWrt 构建系统](https://openwrt.org/docs/guide-developer/build-system/install-buildsystem)要求的软件包。
- Git、Bash、curl、Python、GNU make、C 编译器和 `sha256sum`。
- 可访问 `git.openwrt.org`、GitHub 和配置的软件包 feeds。
- 完整构建建议预留约 80 GB 磁盘空间。

## 快速开始

```sh
git clone https://github.com/hughzadora/openwrt-x86-64-turboacc.git
cd openwrt-x86-64-turboacc
./scripts/build-firmware --channel stable --prepare-only
./scripts/build-firmware --channel stable
```

准备命令会在被忽略的 `build/` 目录中获取固定版本的源码，并准备 feeds、集成内容和配置。完整固件编译可能需要数小时。

## 构建产物与发布

收集的镜像、清单、校验和及 provenance 输入位于 `build/out-stable/`。使用产物前请验证 `SHA256SUMS.txt`。构建成功只能证明编译和产物收集完成，不能证明固件能在每台设备上启动或升级。

项目采用不可变的线性 `v0.1.N` 发布序列。重建后合并到 main 的提交作为 `v0.1.0`；之后按 first-parent 提交递增末尾数字。具体发布证据和恢复规则见[版本管理文档](docs/reference/versioning.md)。

## 开发

请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，再使用固定版本的 Bun 工具链和[开发指南](docs/development/guide.md)中的 `just` 命令。`INDEX.md` 说明仓库目录的职责与权威配置来源。

## 关于

本仓库是 OpenWrt stable 的轻量集成层，并非 OpenWrt 源码分支。仓库负责维护构建契约、源码版本锁、配置种子、验证机制和发布 provenance。项目通过固定版本依赖使用 Rill Standard v0.1.42；产品目标与发布证据仍由本项目维护。

## 许可证

仓库自有构建脚本、文档和原创集成材料采用 GPL-2.0-only，详见 [LICENSE](LICENSE)。Vendored TurboACC 与 MaoFan 材料保留各自声明的上游许可证。OpenWrt 和其他第三方组件继续适用其原有声明与许可证。

## 致谢

- [OpenWrt](https://github.com/openwrt/openwrt)：提供 stable 构建系统和官方 feeds。
- [kenzok8/small-package](https://github.com/kenzok8/small-package)：提供集成的 OpenClash 软件包。
- [mufeng05/turboacc](https://github.com/mufeng05/turboacc)：提供 TurboACC 软件包及内核/netfilter 补丁。
- [huladabang/luci-theme-maofan](https://github.com/huladabang/luci-theme-maofan)：提供 MaoFan 主题。

确切版本及必需的许可证声明随固定构建输入和 `patches/` 中的材料维护。
