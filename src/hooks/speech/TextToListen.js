import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useLocalStorage } from '../../components/settings/settings.hook';
import { SettingEnum } from '../../enum/SwttingEnum';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';

export function useTextToListen({ initListen, disabled, profanityLevel = 0 }) {
    const timestampInterval = 120000; // 5 minutes
    const [savedText, setSavedText] = useLocalStorage(SettingEnum.TRANSCRIPT);
    const [listeningEnabled, setListeningEnabled] = useState(false);
    const {
        listening,
        transcript,
        finalTranscript,
        resetTranscript,
        browserSupportsSpeechRecognition,
        browserSupportsContinuousListening
    } = useSpeechRecognition({clearTranscriptOnListen: false});

    const timestampRef = useRef(null);
    const formattedDatetime = (datetime) => Intl.DateTimeFormat('en-US', { dateStyle: 'short', timeStyle: 'medium' }).format(datetime ?? new Date());
    const formaatedTimestamp = () => `<span class="timestamp">${formattedDatetime(timestampRef.current[0])}</span>`;

    const getFullTranscript = () => {
        if (!transcript) {
            return savedText;
        }

        const fullTranscript = [savedText];
        if (timestampRef.current === null) {
            timestampRef.current = [new Date(), true];
        }

        fullTranscript.push(timestampRef.current[1] ? formaatedTimestamp(): ' ');
        fullTranscript.push(transcript);

        return fullTranscript.filter(Boolean).join('<br />');
    };

    const saveTranscript = (text) => {
        setSavedText(text ?? getFullTranscript());
        resetTranscript();

        if (text === '' || (new Date() - timestampRef.current[0]) > timestampInterval) {
            timestampRef.current = null;
        }else {
            timestampRef.current[1] = false; // true is ready for a new timestamp, otherwise it is not ready yet.
        }
    };

    useEffect(() => {
        if (finalTranscript !== '') {
            saveTranscript();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [finalTranscript]);

    useEffect(() => {
        if (initListen && !listeningEnabled) {
            setListeningEnabled(true);
        }
    },[initListen, listeningEnabled])

    useEffect(() => {
        if ((disabled || !listeningEnabled) && listening) {
            SpeechRecognition.stopListening();
            SpeechRecognition.abortListening();
        }

        if (!disabled && listeningEnabled && !listening) {
            const recognition = SpeechRecognition.getRecognition();
            if (recognition) {
                recognition.unspokenPunctuation = true;
                recognition.maxAlternatives = profanityLevel;
            }
            SpeechRecognition.startListening({ continuous: browserSupportsContinuousListening, interimResults: true, language:'en-US' });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [listeningEnabled, listening, disabled]);

    useEffect(() => {
        const updateProfanity = async() => {
            setListeningEnabled(false);
            await new Promise((resolve) => setTimeout(resolve, 150));
            setListeningEnabled(true);
        }
        if (listening && listeningEnabled) {
            updateProfanity();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[profanityLevel])

    useEffectEvent(() => {
        const handleBeforeUnload = (e) => {
            saveTranscript()
        };

        window.addEventListener('beforeunload', handleBeforeUnload);
    
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };    
    });

    return {
        textToListen: getFullTranscript(),
        listening,
        onStartListen: () => setListeningEnabled(true),
        onStopListen: () => setListeningEnabled(false),
        onTextListenClear: () => saveTranscript(''),
        isSupport: browserSupportsSpeechRecognition && browserSupportsContinuousListening};
}