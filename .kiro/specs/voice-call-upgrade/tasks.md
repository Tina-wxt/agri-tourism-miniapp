# Implementation Plan

- [x] 1. Refactor page data structure and state management



  - [x] 1.1 Update voice-call.js data structure with new state fields

    - Add callState, isMuted, subtitles, currentSubtitle, statusText fields
    - Remove isRecording, isLoading fields (replaced by callState)
    - _Requirements: 1.1, 7.1_

  - [x] 1.2 Write property test for state management

    - **Property 12: Ready state shows prompt**
    - **Validates: Requirements 7.1**

- [x] 2. Implement VAD (Voice Activity Detection) module


  - [x] 2.1 Create VAD detector utility in utils/vad-detector.js


    - Implement volume-based speech detection using RecorderManager frameRecorded event
    - Configure silence threshold, silence duration, min speech duration
    - _Requirements: 4.1, 4.2, 4.3_
  - [x] 2.2 Write property test for VAD state transitions


    - **Property 4: VAD active only in non-muted state**
    - **Property 5: Speech detection triggers recording**
    - **Property 6: Speech end triggers processing**
    - **Validates: Requirements 4.1, 4.2, 4.3**

- [x] 3. Implement mute functionality


  - [x] 3.1 Add mute state toggle logic in voice-call.js


    - Implement toggleMute function to switch isMuted state
    - Stop/resume VAD and recording based on mute state
    - _Requirements: 2.1, 2.2_
  - [x] 3.2 Write property test for mute toggle


    - **Property 1: Mute toggle transitions state correctly**
    - **Property 3: Mute indicator matches mute state**
    - **Validates: Requirements 2.1, 2.2, 2.4**
  - [x] 3.3 Write property test for AI playback during mute

    - **Property 2: AI playback works regardless of mute state**
    - **Validates: Requirements 2.3**

- [x] 4. Implement continuous listening mode


  - [x] 4.1 Modify initRecorder to support continuous recording with VAD


    - Configure recorder for continuous mode with frameRecorded callback
    - Integrate VAD detector for automatic speech boundary detection
    - _Requirements: 1.3, 4.1_

  - [x] 4.2 Implement auto-start listening on page load

    - Start VAD monitoring after welcome message completes
    - Set callState to 'ready' and show prompt text
    - _Requirements: 1.2, 1.3, 7.1_
  - [x] 4.3 Write property test for user speech interruption


    - **Property 7: User speech interrupts AI playback**
    - **Validates: Requirements 4.4**

- [x] 5. Checkpoint - Ensure all tests pass


  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement real-time subtitle system


  - [x] 6.1 Create subtitle manager utility in utils/subtitle-manager.js

    - Implement addUserSubtitle, addAISubtitle, clearSubtitles functions
    - Manage subtitle array with type, content, timestamp fields
    - _Requirements: 6.1, 6.2_

  - [x] 6.2 Update voice-call.js to display subtitles
    - Add subtitle display logic in sendAudioToCoze response handler
    - Add subtitle display logic in playSiliconAudio for AI responses
    - _Requirements: 6.1, 6.2, 6.4_
  - [x] 6.3 Write property test for subtitle display


    - **Property 9: User subtitle display**
    - **Property 10: AI subtitle display**
    - **Property 11: Subtitle styling by speaker type**
    - **Validates: Requirements 6.1, 6.2, 6.3**

- [x] 7. Update UI layout and styling


  - [x] 7.1 Redesign voice-call.wxml with new layout


    - Remove record button, keep only mute and hang-up buttons
    - Add subtitle display area with auto-scroll
    - Add status prompt text area
    - _Requirements: 1.1, 6.4, 7.1_

  - [x] 7.2 Update voice-call.wxss with new styles

    - Add mute button styles (active/inactive states)
    - Add subtitle styles (user vs AI differentiation)
    - Add status prompt styles
    - Remove loading overlay styles
    - _Requirements: 2.4, 6.3, 7.2_

  - [x] 7.3 Write property test for avatar animation

    - **Property 8: Avatar animation during speaking**
    - **Validates: Requirements 5.2, 7.3**



- [x] 8. Remove modal overlays and implement inline feedback
  - [x] 8.1 Remove loading overlay from voice-call.wxml
    - Delete loading-overlay element and related conditional rendering
    - _Requirements: 7.4, 7.5_

  - [x] 8.2 Implement inline status updates in voice-call.js
    - Update callStatus text for each state transition
    - Remove wx.showLoading and wx.hideLoading calls
    - Replace wx.showToast error messages with inline display
    - _Requirements: 5.3, 7.4, 7.5_
  - [x] 8.3 Write property test for inline feedback


    - **Property 13: All feedback is inline without modals**
    - **Validates: Requirements 7.2, 7.4, 7.5**

- [x] 9. Implement hang-up functionality



  - [x] 9.1 Update hangUp function in voice-call.js

    - Remove confirmation modal, execute immediate hang-up
    - Stop VAD, recorder, and audio playback
    - Release all audio resources
    - Navigate back to previous page
    - _Requirements: 3.1, 3.2, 3.3_

- [x] 10. Checkpoint - Ensure all tests pass

  - Ensure all tests pass, ask the user if questions arise.


- [x] 11. Integration and polish
  - [x] 11.1 Test complete conversation flow

    - Verify welcome message plays on entry
    - Verify continuous listening activates after welcome
    - Verify natural conversation without button presses
    - _Requirements: 1.2, 1.3, 4.1_

  - [x] 11.2 Optimize audio latency
    - Reduce silence detection threshold for faster response
    - Optimize cloud function call timing
    - _Requirements: 5.1_

- [x] 12. Final Checkpoint - Ensure all tests pass


  - Ensure all tests pass, ask the user if questions arise.
