# Hermes 回复提示音

Hermes Desktop 的可视化 MP3 提示音管理插件：多选导入、试听 / 停止、音量、重命名、确认删除。**回复成功、回复失败、等待审批、需要回答**分别设置铃声和开关；手动中止不响。不修改 Hermes 主程序，无需构建或后端。

### v2.1.0 内置铃声

鹅叫、叮叮、曼波、皮卡丘、警告、公告、skype、哇、苹果、阿斗，共 10 个，均内嵌在单个 `plugin.js`，新设备无需额外导入。这 9 个新增 MP3 经用户明确同意随公开仓库发布；只包含音频，不包含 Telegram 账号、文档 ID 或导出清单。音频 SHA-256 见 `assets/bundled-tones.json`。

## 新设备安装

1. 安装支持 Desktop Plugin SDK 的 [Hermes Desktop](https://hermes-agent.nousresearch.com/docs/user-guide/desktop/)。不适用于 CLI、Telegram 网关或 Web Dashboard。
2. 到 [Releases](https://github.com/jiemo9527/hermes-completion-sounds/releases/latest) 下载 `goose-sound-v2.1.0.zip`，解压得到 `goose-sound` 文件夹。
3. 放到桌面应用实际使用的 Hermes 数据目录下，最终结构为：

   ```text
   <Hermes 数据目录>/desktop-plugins/goose-sound/plugin.js
   ```

   常见默认位置：

   - Windows 桌面安装：`%LOCALAPPDATA%\Hermes\desktop-plugins\goose-sound\plugin.js`
   - macOS / Linux：`~/.hermes/desktop-plugins/goose-sound/plugin.js`

   **以桌面应用实际目录为准**：若设置了 `HERMES_HOME`，或安装方式使用不同目录，请用其真实目录。已有磁盘插件时，可在插件设置打开插件文件夹确认根目录。不要误放到 Python 插件的 `plugins` 文件夹。

4. 通常自动热加载。未出现时，命令面板运行 **Reload desktop plugins**；曾手动停用过则需在插件设置重新启用。
5. 点击左侧 **回复提示音**，或命令面板搜索 **管理回复提示音**，进入界面导入 MP3。

也可以只 [下载 plugin.js](https://github.com/jiemo9527/hermes-completion-sounds/releases/download/v2.1.0/plugin.js) 放到上述位置。10 个内置铃声已内嵌，不需要单独 MP3，安装时无需 Node.js / npm。文件夹必须叫 `goose-sound`，不要复制成第二个不同 ID 的声音插件。

## 使用、更新与卸载

- 每个 MP3 上限 16 MiB，支持多选导入。导入后保存副本，不再依赖原文件位置。
- 音效库的点选用于试听；**自动通知在上方按类型选择铃声**，设置自动保存。内置铃声不可删除；删除自定义音效后，引用它的通知类型恢复各自默认音效。
- 自动提示遵循 Hermes 全局静音；主动试听不受静音限制。
- 页面内关闭「启用回复提示音」会保持静音并压制内置完成音；关闭整个插件则恢复 Hermes 内置行为。
- 更新：备份并替换同一位置的 `plugin.js`。保持相同 ID 和用户数据时，设置及已导入音频仍在。
- 卸载：先停用，再移除插件文件夹。移除代码不等于清理已导入的本地音效数据。

## 换设备后的音效

**插件代码不包含你后来导入的 MP3，音效库不会自动跨设备同步。** 新设备自带上述 10 个内置铃声；后来自行导入的其他音频需要重新导入，请另外保管原始文件。当前没有音效库导出 / 云同步功能。

- 设置使用 `ctx.storage`；音频以 Blob 保存在 IndexedDB `hermes.plugin.goose-sound.audio` / `tracks`，不塞进普通设置项。
- 不上传音频、不发网络请求、不申请广泛目录访问。
- 清理应用站点数据 / 重置用户数据会丢失音效库和设置。
- 多窗口不实时同步音效库，重新加载插件 / 窗口后读取。

## 兼容性

- Windows Hermes Desktop 已验证热加载、页面、试听与停止。macOS / Linux 未做真实客户端测试。
- 页面和设置使用 SDK 注册；避免内置音双响沿用 `claimAmbientCue` 桥接及 `sound:<sessionId>` 锁。这不是稳定的 SDK 音效替换接口，Hermes 更新相关实现后可能需要适配。
- 优先监听 canonical 网关 `approval.request` / `clarify.request` 事件，以请求 ID 去重，回放事件不响。
- 旧版网关只发 server-request、SDK 无订阅入口时，兼容检测页面里真实渲染的审批 / 提问卡片。插件加载时已有卡片作为静音基线；不读取问题 / 命令 / 密码内容，也不修改卡片或自动回答。隐藏后台会话未渲染的卡片无法靠此路径提醒；切换会话才渲染的待处理卡片可能届时提醒，不能当作全局事件监听。
- 兼容路径依赖当前桌面 DOM 属性，Hermes 改版后可能需要适配。canonical 事件可覆盖未显示会话；不额外增加轮询。
- 成功 / 失败 / 审批 / 提问 / 中止 / 回放 / 静音规则通过程序模拟事件测试；未人为制造真实推理故障。
- 导入检查扩展名、大小、常见 MP3 头部；不保证所有损坏文件在导入阶段被识别，解码错误会在播放时提示。

## 开发测试

Node.js 26+，无第三方依赖，无需安装 npm 包：

```sh
node --check plugin.js
node --experimental-vm-modules --test tests/core.test.mjs
```

也可运行 `npm test`。GitHub Actions 在 push / pull request 时执行检查。VM Modules 实验性警告只来自测试加载器。

发布包包含 `goose-sound/plugin.js` 和本说明，附 `SHA256SUMS.txt` 用于校验完整性。

> 内置音频来自用户原插件及其提供的铃声文件，仅记录来源，不额外声明第三方音频授权；公开发布不等于授予音频版权。后来自行导入的 MP3 不进入源码或发布包。
