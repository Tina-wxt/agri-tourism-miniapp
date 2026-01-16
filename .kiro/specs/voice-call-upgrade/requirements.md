# Requirements Document

## Introduction

本文档定义了"溪小柚"语音功能从当前"按住说话"模式升级为"实时通话"模式的需求规范。升级后的语音交互将模拟真实电话通话体验，用户进入通话页面后无需任何手动触发操作，系统即刻开始实时拾音，实现与"溪小柚"的自然连续对话。

## Glossary

- **Voice_Call_System**: 语音通话系统，负责管理用户与溪小柚之间的实时语音交互
- **Xi_Xiaoyou**: 溪小柚，南溪文旅智能助手的虚拟形象
- **VAD (Voice Activity Detection)**: 语音活动检测，用于自动检测用户是否正在说话
- **Mute_State**: 静音状态，系统不采集用户语音但溪小柚可正常发声
- **Active_State**: 非静音状态，系统持续实时拾音
- **TTS (Text-to-Speech)**: 文本转语音，将溪小柚的回复转换为语音输出
- **ASR (Automatic Speech Recognition)**: 自动语音识别，将用户语音转换为文本

## Requirements

### Requirement 1

**User Story:** As a user, I want to enter a phone-call-like voice interface, so that I can have natural conversations with Xi_Xiaoyou without pressing any buttons.

#### Acceptance Criteria

1. WHEN a user enters the voice call page THEN the Voice_Call_System SHALL display only two core buttons: a mute button and a hang-up button
2. WHEN a user enters the voice call page THEN the Voice_Call_System SHALL immediately trigger Xi_Xiaoyou to speak a welcome greeting within 1 second
3. WHEN a user enters the voice call page in Active_State THEN the Voice_Call_System SHALL automatically begin continuous audio capture without requiring user interaction

### Requirement 2

**User Story:** As a user, I want to control the mute state, so that I can temporarily stop the system from capturing my voice while still hearing Xi_Xiaoyou.

#### Acceptance Criteria

1. WHEN a user taps the mute button in Active_State THEN the Voice_Call_System SHALL transition to Mute_State and stop capturing user audio
2. WHEN a user taps the mute button in Mute_State THEN the Voice_Call_System SHALL transition to Active_State and resume capturing user audio
3. WHILE the Voice_Call_System is in Mute_State THEN the Voice_Call_System SHALL allow Xi_Xiaoyou to continue speaking normally
4. WHILE the Voice_Call_System is in Mute_State THEN the Voice_Call_System SHALL display a visual indicator showing the muted status

### Requirement 3

**User Story:** As a user, I want to end the call easily, so that I can exit the conversation when finished.

#### Acceptance Criteria

1. WHEN a user taps the hang-up button THEN the Voice_Call_System SHALL immediately terminate the voice call session
2. WHEN a user taps the hang-up button THEN the Voice_Call_System SHALL navigate the user back to the previous page
3. WHEN a user taps the hang-up button THEN the Voice_Call_System SHALL release all audio resources including recorder and audio context

### Requirement 4

**User Story:** As a user, I want to speak naturally without pressing buttons, so that I can have a conversation that feels like a real phone call.

#### Acceptance Criteria

1. WHILE the Voice_Call_System is in Active_State THEN the Voice_Call_System SHALL continuously monitor for user speech using VAD
2. WHEN VAD detects user speech start THEN the Voice_Call_System SHALL begin recording the user utterance
3. WHEN VAD detects user speech end THEN the Voice_Call_System SHALL process the recorded audio and send it for recognition
4. WHEN user speech is detected while Xi_Xiaoyou is speaking THEN the Voice_Call_System SHALL interrupt Xi_Xiaoyou playback and prioritize user input

### Requirement 5

**User Story:** As a user, I want smooth and responsive voice interactions, so that the conversation feels natural without noticeable delays.

#### Acceptance Criteria

1. WHEN Xi_Xiaoyou generates a response THEN the Voice_Call_System SHALL begin TTS playback within 3 seconds of receiving the response text
2. WHEN Xi_Xiaoyou is speaking THEN the Voice_Call_System SHALL display a visual animation indicating active speech
3. WHEN the Voice_Call_System encounters a network error THEN the Voice_Call_System SHALL display an inline error message without blocking modal dialogs

### Requirement 6

**User Story:** As a user, I want to see real-time subtitles during the conversation, so that I can follow along with what is being said.

#### Acceptance Criteria

1. WHEN user speech is recognized THEN the Voice_Call_System SHALL display the recognized text as a real-time subtitle in the conversation area
2. WHEN Xi_Xiaoyou speaks THEN the Voice_Call_System SHALL display Xi_Xiaoyou response text as a real-time subtitle synchronized with the audio playback
3. WHILE displaying subtitles THEN the Voice_Call_System SHALL distinguish between user subtitles and Xi_Xiaoyou subtitles using different visual styles
4. WHEN new subtitle content appears THEN the Voice_Call_System SHALL auto-scroll to show the latest content

### Requirement 7

**User Story:** As a user, I want clear visual feedback of the call state, so that I know what the system is doing at all times.

#### Acceptance Criteria

1. WHEN the Voice_Call_System is ready to receive user speech THEN the Voice_Call_System SHALL display a prompt text "你可以开始说话" (You can start speaking)
2. WHILE the Voice_Call_System is capturing audio THEN the Voice_Call_System SHALL display a visual indicator showing listening state without modal overlays
3. WHILE Xi_Xiaoyou is speaking THEN the Voice_Call_System SHALL animate the Xi_Xiaoyou avatar to indicate active speech
4. WHEN the call state changes THEN the Voice_Call_System SHALL update the status text inline without displaying blocking modal dialogs
5. WHILE the Voice_Call_System is processing THEN the Voice_Call_System SHALL show processing state through inline status text instead of overlay dialogs
