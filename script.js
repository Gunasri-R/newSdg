// VoiceInsist - Complete JavaScript (UPDATED)

let currentUser = null;
let isListening = false;
let recognition = null;
let currentTransaction = { recipient: '', amount: 0, method: 'voice' };
let currentStep = 1;
let currentTransactionStep = 1;
let otpTimerInterval;

const FIXED_OTP = "12345";
const FIXED_PIN = "1234";

function initVoiceRecognition() {
    if ('webkitSpeechRecognition' in window) {
        recognition = new webkitSpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        
        recognition.onstart = function() {
            isListening = true;
            updateVoiceFeedback('🎤 Microphone is ON... Speak now');
            animateVoiceVisualizer(true);
        };
        
        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript.toLowerCase();
            updateVoiceFeedback(`Heard: "${transcript}"`);
            processVoiceCommand(transcript);
        };
        
        recognition.onerror = function(event) {
            updateVoiceFeedback('Error: ' + event.error);
            isListening = false;
            animateVoiceVisualizer(false);
        };
        
        recognition.onend = function() {
            isListening = false;
            animateVoiceVisualizer(false);
            updateVoiceFeedback('Ready for voice commands');
        };
    } else {
        updateVoiceFeedback('Voice recognition not supported. Using OTP verification.');
    }
}

function startListeningWithDelay(message, speakTextMsg, delay = 3000) {
    updateVoiceFeedback(message);
    speakText(speakTextMsg);
    
    // Show countdown
    let countdown = delay / 1000;
    const countdownInterval = setInterval(() => {
        if (countdown > 0) {
            updateVoiceFeedback(`${message} (${countdown}...)`);
            countdown--;
        } else {
            clearInterval(countdownInterval);
            if (recognition && !isListening) {
                recognition.start();
            }
        }
    }, 1000);
}

function processVoiceCommand(command) {
    console.log('Processing:', command);
    
    if (command.includes('login') || command.includes('log in')) {
        handleVoiceLogin();
    }
    else if (command.includes('send money') || command.includes('transfer')) {
        handleSendMoneyCommand(command);
    }
    else if (command.includes('to ') && command.includes('rupees')) {
        handleSendMoneyDetails(command);
    }
    else if (command.includes('balance')) {
        handleBalanceCheck();
    }
    else if (command.includes('history')) {
        handleHistoryCommand();
    }
    else if (command.includes('emergency lock')) {
        emergencyLock();
    }
    else if (command.includes('help')) {
        provideVoiceHelp();
    }
    else {
        updateVoiceFeedback(`Command not recognized. Say "Help" for options.`);
    }
}

function handleVoiceLogin() {
    startListeningWithDelay(
        '🔐 Voice login - Speak after instructions',
        'Please say your security phrase for voice login',
        4000
    );
}

function handleSendMoneyCommand(command) {
    startListeningWithDelay(
        '💸 Send money - Speak recipient and amount',
        'Please say: Send money to recipient name amount rupees. Example: Send money to John 1000 rupees',
        5000
    );
}

function handleSendMoneyDetails(command) {
    const amountMatch = command.match(/(\d+)\s*(rupees|rs)/i);
    const recipientMatch = command.match(/to\s+([a-zA-Z]+)/i);
    
    if (recipientMatch) currentTransaction.recipient = recipientMatch[1];
    if (amountMatch) currentTransaction.amount = parseInt(amountMatch[1]);
    
    if (currentTransaction.recipient && currentTransaction.amount > 0) {
        updateVoiceFeedback(`✅ Sending ₹${currentTransaction.amount} to ${currentTransaction.recipient}`);
        speakText(`Processing transfer of ${currentTransaction.amount} rupees to ${currentTransaction.recipient}`);
        
        // Move to verification step after delay
        setTimeout(() => {
            if (window.location.href.includes('send-money.html')) {
                nextTransactionStep();
                startVoiceVerification();
            }
        }, 3000);
    }
}

function startVoiceVerification() {
    startListeningWithDelay(
        '🔐 Voice verification - Speak security phrase',
        'Please speak your security phrase: My voice is my secure password',
        4000
    );
}

function completeTransaction() {
    updateVoiceFeedback('✅ Transaction completed successfully!');
    speakText('Transaction completed. Money transferred securely.');
    setTimeout(() => navigateTo('success.html'), 2000);
}

function showOTPFallback() {
    const otpModal = document.getElementById('otpModal');
    if (otpModal) {
        otpModal.style.display = 'flex';
        startOTPTimer();
        updateVoiceFeedback('📱 OTP sent to your mobile: 12345');
        speakText('OTP 1 2 3 4 5 has been sent to your registered mobile.');
    }
}

function closeModal() {
    const otpModal = document.getElementById('otpModal');
    if (otpModal) otpModal.style.display = 'none';
}

function verifyOTP() {
    const enteredOTP = document.getElementById('otpInput')?.value;
    if (enteredOTP === FIXED_OTP) {
        updateVoiceFeedback('✅ OTP verified successfully!');
        speakText('OTP verification successful.');
        closeModal();
        setTimeout(() => navigateTo('send-money.html'), 1500);
    } else {
        updateVoiceFeedback('❌ Invalid OTP. Please try again.');
        speakText('Invalid OTP. Please try again.');
    }
}

function resendOTP() {
    updateVoiceFeedback('📱 New OTP sent: 12345');
    speakText('New OTP 1 2 3 4 5 has been sent to your mobile.');
    resetOTPTimer();
}

function startOTPTimer() {
    let timeLeft = 120;
    const timerElement = document.getElementById('otpTimer');
    if (!timerElement) return;
    
    clearInterval(otpTimerInterval);
    otpTimerInterval = setInterval(() => {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        if (timeLeft <= 0) clearInterval(otpTimerInterval);
        timeLeft--;
    }, 1000);
}

function resetOTPTimer() {
    clearInterval(otpTimerInterval);
    startOTPTimer();
}

// Voice Enrollment Functions
function nextStep(step) {
    if (step) currentStep = step; else currentStep++;
    updateEnrollmentStep();
}

function previousStep(step) {
    if (step) currentStep = step; else currentStep--;
    updateEnrollmentStep();
}

function updateEnrollmentStep() {
    document.querySelectorAll('.enrollment-step').forEach(step => step.classList.remove('active'));
    const currentStepElement = document.getElementById(`step${currentStep}`);
    if (currentStepElement) currentStepElement.classList.add('active');
    
    document.querySelectorAll('.progress-steps .step').forEach((step, index) => {
        if (index + 1 <= currentStep) step.classList.add('active');
        else step.classList.remove('active');
    });
}

function startRecording(phraseNumber) {
    const btn = document.getElementById(`recordBtn${phraseNumber}`);
    const status = document.getElementById(`status${phraseNumber}`);
    const nextBtn = document.getElementById(`nextStep${phraseNumber + 1}`);
    
    if (btn && status) {
        updateVoiceFeedback('🎤 Recording will start in 3 seconds...');
        speakText('Recording starting in 3 seconds. Please get ready to speak.');
        
        let countdown = 3;
        const countdownInterval = setInterval(() => {
            if (countdown > 0) {
                updateVoiceFeedback(`🎤 Recording in ${countdown}...`);
                countdown--;
            } else {
                clearInterval(countdownInterval);
                btn.innerHTML = '<span class="btn-icon">🔴</span> Recording...';
                btn.disabled = true;
                status.textContent = 'Recording... Please speak clearly';
                updateVoiceFeedback('🎤 Recording... Speak now!');
                speakText('Speak now.');
                
                setTimeout(() => {
                    btn.innerHTML = '<span class="btn-icon">✅</span> Recorded Successfully';
                    status.textContent = 'Voice sample recorded successfully!';
                    if (nextBtn) nextBtn.disabled = false;
                    updateVoiceFeedback(`✅ Voice sample ${phraseNumber} recorded`);
                    speakText(`Voice sample ${phraseNumber} recorded successfully.`);
                }, 4000);
            }
        }, 1000);
    }
}

function completeEnrollment() {
    updateVoiceFeedback('🎉 Voice enrollment completed!');
    speakText('Congratulations! Your voice identity has been successfully enrolled.');
    setTimeout(() => navigateTo('index.html'), 2000);
}

// Common Functions
function updateVoiceFeedback(message) {
    const feedbackElement = document.getElementById('feedbackText') || 
                           document.getElementById('enrollmentFeedback') ||
                           document.getElementById('transactionFeedback') ||
                           document.getElementById('historyFeedback');
    if (feedbackElement) feedbackElement.textContent = message;
}

function speakText(text) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.volume = 0.8;
        window.speechSynthesis.speak(utterance);
    }
}

function animateVoiceVisualizer(active) {
    const visualizer = document.getElementById('voiceVisualizer');
    if (!visualizer) return;
    const bars = visualizer.querySelectorAll('.bar');
    bars.forEach((bar, index) => {
        bar.style.animation = active ? `voicePulse 1.5s infinite ease-in-out ${index * 0.1}s` : 'none';
    });
}

function navigateTo(page) { window.location.href = page; }
function goBack() { window.history.back(); }

function emergencyLock() {
    if (confirm('🚨 EMERGENCY LOCK - Lock your account?')) {
        updateVoiceFeedback('🔒 Account locked for security');
        speakText('Emergency lock activated. Account secured.');
        setTimeout(() => navigateTo('index.html'), 2000);
    }
}

function handleBalanceCheck() {
    updateVoiceFeedback('💰 Your balance: ₹25,670.50');
    speakText('Your current account balance is 25,670 rupees 50 paise.');
}

function handleHistoryCommand() {
    startListeningWithDelay(
        '📊 History search - Speak your search',
        'What transactions would you like to see? Say: show transactions for today, or show sent transactions',
        4000
    );
}

function provideVoiceHelp() {
    const helpMsg = 'You can say: Login, Send money to name amount, Check balance, History, or Emergency lock';
    updateVoiceFeedback(helpMsg);
    speakText(helpMsg);
}

function startVoiceLogin() {
    startListeningWithDelay(
        '🔐 Voice login - Speak after instructions',
        'Please say: Login to my account',
        4000
    );
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initVoiceRecognition();
    setTimeout(() => {
        if (localStorage.getItem('voiceFeedback') !== 'false') {
            speakText('Welcome to Voice Insist. Say Help for available commands.');
        }
    }, 1000);
});

// Global functions
window.startVoiceLogin = startVoiceLogin;
window.navigateTo = navigateTo;
window.goBack = goBack;
window.emergencyLock = emergencyLock;
window.nextStep = nextStep;
window.previousStep = previousStep;
window.startRecording = startRecording;
window.completeEnrollment = completeEnrollment;
window.verifyOTP = verifyOTP;
window.resendOTP = resendOTP;
window.closeModal = closeModal;
window.startListeningWithDelay = startListeningWithDelay;

