const { CallClient, VideoStreamRenderer, LocalVideoStream } = require('@azure/communication-calling');
const { AzureCommunicationTokenCredential } = require('@azure/communication-common');

let callAgent;
let deviceManager;
let call;
let incomingCall;
let localVideoStream;
let localVideoStreamRenderer;

const userAccessToken = document.getElementById('user-access-token');
const calleeAcsUserId = document.getElementById('callee-acs-user-id');
const initializeCallAgentButton = document.getElementById('initialize-call-agent');
const startCallButton = document.getElementById('start-call-button');
const hangUpCallButton = document.getElementById('hangup-call-button');
const acceptCallButton = document.getElementById('accept-call-button');
const connectedLabel = document.getElementById('connectedLabel');
const remoteVideosGallery = document.getElementById('remoteVideosGallery');
const localVideoContainer = document.getElementById('localVideoContainer');

// Initialize Call Agent
initializeCallAgentButton.onclick = async () => {
    try {
        const callClient = new CallClient();
        const tokenCredential = new AzureCommunicationTokenCredential(userAccessToken.value.trim());
        callAgent = await callClient.createCallAgent(tokenCredential);

        deviceManager = await callClient.getDeviceManager();
        await deviceManager.askDevicePermission({ audio: true, video: true });

        callAgent.on('incomingCall', (args) => {
            incomingCall = args.incomingCall;
            acceptCallButton.disabled = false;
            startCallButton.disabled = true;
        });

        startCallButton.disabled = false;
        initializeCallAgentButton.disabled = true;
    } catch (error) {
        console.error(error);
    }
};

// Start call
startCallButton.onclick = async () => {
    try {
        localVideoStream = await createLocalVideoStream();
        const videoOptions = localVideoStream ? { localVideoStreams: [localVideoStream] } : undefined;
        call = callAgent.startCall([{ communicationUserId: calleeAcsUserId.value.trim() }], { videoOptions });
        subscribeToCall(call);
    } catch (error) {
        console.error(error);
    }
};

// Accept call
acceptCallButton.onclick = async () => {
    try {
        localVideoStream = await createLocalVideoStream();
        const videoOptions = localVideoStream ? { localVideoStreams: [localVideoStream] } : undefined;
        call = await incomingCall.accept({ videoOptions });
        subscribeToCall(call);
        acceptCallButton.disabled = true;
    } catch (error) {
        console.error(error);
    }
};

// Subscribe to call events
function subscribeToCall(call) {
    call.on('stateChanged', () => {
        if (call.state === 'Connected') {
            connectedLabel.hidden = false;
            hangUpCallButton.disabled = false;
        } else if (call.state === 'Disconnected') {
            connectedLabel.hidden = true;
            hangUpCallButton.disabled = true;
            startCallButton.disabled = false;
        }
    });
}

// Create local video stream
async function createLocalVideoStream() {
    const cameras = await deviceManager.getCameras();
    if (cameras.length > 0) {
        return new LocalVideoStream(cameras[0]);
    }
    return undefined;
}

// Hang up call
hangUpCallButton.onclick = async () => {
    if (call) {
        await call.hangUp();
    }
};
