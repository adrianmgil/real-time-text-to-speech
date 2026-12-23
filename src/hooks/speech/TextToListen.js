import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalStorage } from '../../components/settings/settings.hook';
import { SettingEnum } from '../../enum/SwttingEnum';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';

export function useTextToListen({ initListen, disabled, profanityLevel = 0 }) {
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
    const formaatedTimestamp = useCallback(() => `<span class="timestamp">${formattedDatetime(timestampRef.current)}</span>`, []);

    const getFullTranscript = useCallback(() => {
        if (finalTranscript) {
            return [savedText, formaatedTimestamp(), finalTranscript].filter(Boolean).join('<br>');
        }

        if (!timestampRef.current) {
            timestampRef.current = new Date();
        }

        if (transcript) {
            return [savedText, formaatedTimestamp(), transcript].filter(Boolean).join('<br>');
        }

        return [savedText].filter(Boolean).join('<br>');
    }, [savedText, transcript, finalTranscript, formaatedTimestamp]);

    const handleResetTranscript = useCallback((text = '') => {
        timestampRef.current = null;
        setSavedText(text);
        resetTranscript();
    },[setSavedText, resetTranscript]);

    const saveTranscript = useCallback(() => {
        handleResetTranscript(getFullTranscript);
    },[handleResetTranscript, getFullTranscript]);

    useEffect(() => {
        if (finalTranscript) {
            saveTranscript();
        }
    }, [finalTranscript, saveTranscript]);

    useEffect(() => {
        if (initListen && !listeningEnabled) {
            setListeningEnabled(true);
        }
    },[initListen, listeningEnabled])

    useEffect(() => {
        if ((disabled || !listeningEnabled) && listening) {
            SpeechRecognition.abortListening();
        }
        if (!disabled && listeningEnabled && !listening) {
            const recognition = SpeechRecognition.getRecognition();
            if (recognition) {
                recognition.unspokenPunctuation = true;
                recognition.maxAlternatives = profanityLevel;
            }
        console.log(listening);
        console.log(listeningEnabled);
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

    useEffect(() => {
        window.addEventListener('beforeunload', saveTranscript);
    
        return () => {
            window.removeEventListener('beforeunload', saveTranscript);
        };    
    },[saveTranscript])

    return {
        textToListen: getFullTranscript(),
        listening,
        onStartListen: () => setListeningEnabled(true),
        onStopListen: () => setListeningEnabled(false),
        onTextListenClear: () => handleResetTranscript(),
        isSupport: browserSupportsSpeechRecognition && browserSupportsContinuousListening};
}