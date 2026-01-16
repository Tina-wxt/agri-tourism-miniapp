# Design Document: Voice Call Upgrade

## Overview

本设计文档描述将"溪小柚"语音功能从"按住说话"模式升级为"实时通话"模式的技术方案。升级后用户进入通话页面即可自然对话，无需手动触发录音，系统通过VAD（语音活动检测）自动识别用户说话，实现类似真实电话的交互体验。

### 核心变更

| 现有方案 | 升级方案 |
|---------|---------|
| 按住说话按钮 | 自动持续拾音 |
| 手动触发录音 | VAD自动检测语音 |
| 处理中弹窗 | 内联状态显示 |
| 单条消息气泡 | 实时字幕流 |

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Voice Call Page                       │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │
│  │   Avatar    │  │   Status    │  │    Subtitle     │  │
│  │  Component  │  │  Component  │  │    Component    │  │
│  └─────────────┘  └─────────────┘  └─────────────────┘  │
│                                                          │
│  ┌─────────────────────────────────────────────────────┐│
│  │              Control Buttons                         ││
│  │    [Mute Button]           [Hang Up Button]         ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                  Voice Manager                           │
├─────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │   Recorder   │  │     VAD      │  │    Audio     │   │
│  │   Manager    │  │   Detector   │  │    Player    │   │
│  └──────────────┘  └──────────────┘  └──────────────┘   │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                  Cloud Function                          │
│              (callSiliconFlow)                           │
├─────────────────────────────────────────────────────────┤
│  ASR (语音识别) → LLM (对话生成) → TTS (语音合成)        │
└─────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. VoiceCallPage (页面组件)

主页面组件，管理整体状态和子组件协调。

```javascript
// 页面数据结构
data: {
  // 通话状态
  callState: 'connecting' | 'ready' | 'listening' | 'processing' | 'speaking' | 'error',
  isMuted: false,
  
  // 字幕数据
  subtitles: [
    { type: 'ai' | 'user', content: string, timestamp: number }
  ],
  currentSubtitle: string,  // 当前正在显示的字幕
  
  // 提示文本
  statusText: string,       // 如 "你可以开始说话"
  
  // 组件引用
  recorderManager: RecorderManager,
  audioContext: InnerAudioContext,
  
  // 对话历史
  conversationHistory: []
}
```

### 2. VAD Detector (语音活动检测器)

基于音量阈值的简易VAD实现，用于检测用户是否正在说话。

```javascript
interface VADConfig {
  silenceThreshold: number;    // 静音阈值 (dB)
  silenceDuration: number;     // 静音持续时间触发结束 (ms)
  minSpeechDuration: number;   // 最小有效语音时长 (ms)
}

interface VADDetector {
  start(): void;               // 开始检测
  stop(): void;                // 停止检测
  onSpeechStart: () => void;   // 语音开始回调
  onSpeechEnd: () => void;     // 语音结束回调
}
```

### 3. Subtitle Manager (字幕管理器)

管理实时字幕的显示和更新。

```javascript
interface SubtitleManager {
  addUserSubtitle(text: string): void;    // 添加用户字幕
  addAISubtitle(text: string): void;      // 添加AI字幕
  clearSubtitles(): void;                  // 清空字幕
  getCurrentSubtitle(): string;            // 获取当前字幕
}
```

### 4. Audio Controller (音频控制器)

统一管理录音和播放。

```javascript
interface AudioController {
  startRecording(): Promise<void>;
  stopRecording(): Promise<string>;  // 返回音频文件路径
  playAudio(base64Data: string): Promise<void>;
  stopPlayback(): void;
  setMuted(muted: boolean): void;
}
```

## Data Models

### CallState 状态机

```
                    ┌──────────────┐
                    │  connecting  │
                    └──────┬───────┘
                           │ 初始化完成
                           ▼
    ┌──────────────────────────────────────────┐
    │                  ready                    │
    │         "你可以开始说话"                   │
    └──────────────────┬───────────────────────┘
                       │ VAD检测到语音
                       ▼
    ┌──────────────────────────────────────────┐
    │                listening                  │
    │            正在聆听...                     │
    └──────────────────┬───────────────────────┘
                       │ VAD检测到静音
                       ▼
    ┌──────────────────────────────────────────┐
    │               processing                  │
    │            思考中...                       │
    └──────────────────┬───────────────────────┘
                       │ 收到AI回复
                       ▼
    ┌──────────────────────────────────────────┐
    │                speaking                   │
    │          溪小柚正在说话...                 │
    └──────────────────┬───────────────────────┘
                       │ 播放完成
                       ▼
                    返回 ready
```

### Subtitle 数据结构

```javascript
{
  type: 'user' | 'ai',
  content: string,
  timestamp: number,
  isComplete: boolean  // 是否为完整句子
}
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Mute toggle transitions state correctly
*For any* call state where isMuted is false, toggling mute should result in isMuted being true and audio capture being stopped; conversely, *for any* call state where isMuted is true, toggling mute should result in isMuted being false and audio capture being resumed.
**Validates: Requirements 2.1, 2.2**

### Property 2: AI playback works regardless of mute state
*For any* mute state (true or false), when AI audio data is received, the audio playback should successfully start and complete.
**Validates: Requirements 2.3**

### Property 3: Mute indicator matches mute state
*For any* mute state, the visual mute indicator visibility should equal the isMuted value.
**Validates: Requirements 2.4**

### Property 4: VAD active only in non-muted state
*For any* call state, VAD monitoring should be active if and only if isMuted is false and callState is 'ready' or 'listening'.
**Validates: Requirements 4.1**

### Property 5: Speech detection triggers recording
*For any* VAD speech-start event when in ready state, the system should transition to listening state and begin recording.
**Validates: Requirements 4.2**

### Property 6: Speech end triggers processing
*For any* VAD speech-end event when in listening state, the system should transition to processing state and send audio for recognition.
**Validates: Requirements 4.3**

### Property 7: User speech interrupts AI playback
*For any* speaking state where AI audio is playing, if VAD detects user speech, the AI playback should be stopped immediately.
**Validates: Requirements 4.4**

### Property 8: Avatar animation during speaking
*For any* call state, the avatar should have the 'playing' animation class if and only if callState is 'speaking'.
**Validates: Requirements 5.2, 7.3**

### Property 9: User subtitle display
*For any* recognized user speech text, the text should appear in the subtitles array with type 'user'.
**Validates: Requirements 6.1**

### Property 10: AI subtitle display
*For any* AI response text, the text should appear in the subtitles array with type 'ai'.
**Validates: Requirements 6.2**

### Property 11: Subtitle styling by speaker type
*For any* subtitle in the subtitles array, the rendered CSS class should be 'user-subtitle' if type is 'user', or 'ai-subtitle' if type is 'ai'.
**Validates: Requirements 6.3**

### Property 12: Ready state shows prompt
*For any* call state equal to 'ready', the statusText should be "你可以开始说话".
**Validates: Requirements 7.1**

### Property 13: All feedback is inline without modals
*For any* state change or processing state, no modal overlay element should be present in the DOM.
**Validates: Requirements 7.2, 7.4, 7.5**

## Error Handling

### Network Errors
- 云函数调用失败时，显示内联错误提示"网络不稳定，请稍后再试"
- 自动重试机制：最多重试2次，间隔1秒
- 错误状态下仍可使用挂断按钮退出

### Audio Errors
- 录音权限被拒绝：显示提示引导用户开启权限
- 音频播放失败：跳过当前音频，继续对话流程
- 录音设备异常：显示错误提示，允许重新开始

### VAD Errors
- VAD检测异常：降级为手动模式（显示临时录音按钮）
- 音量过低：提示用户"请大声一点"

## Testing Strategy

### Property-Based Testing

使用 `fast-check` 库进行属性测试，验证核心状态机逻辑。

```javascript
// 测试框架配置
const fc = require('fast-check')

// 每个属性测试运行至少100次迭代
const testConfig = { numRuns: 100 }
```

### Unit Tests

1. **状态转换测试**
   - 测试各状态之间的合法转换
   - 测试非法状态转换被拒绝

2. **组件测试**
   - VAD检测器的启动/停止
   - 字幕管理器的添加/清空
   - 音频控制器的录音/播放

3. **集成测试**
   - 完整对话流程测试
   - 静音/取消静音流程测试
   - 挂断流程测试

### Test File Structure

```
tests/
├── voice-call/
│   ├── state-machine.test.js      # 状态机属性测试
│   ├── vad-detector.test.js       # VAD检测器测试
│   ├── subtitle-manager.test.js   # 字幕管理器测试
│   └── audio-controller.test.js   # 音频控制器测试
```
