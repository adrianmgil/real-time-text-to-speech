import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalStorage } from '../../components/settings/settings.hook';
import { SettingEnum } from '../../enum/SwttingEnum';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';

export function useTextToListen({ isDebugMode, initListen, disabled }) {
    const [savedText, setSavedText] = useLocalStorage(SettingEnum.TRANSCRIPT);
    const [listeningEnabled, setListeningEnabled] = useState(false);
    const {
        transcript,
        listening,
        finalTranscript,
        resetTranscript,
        browserSupportsSpeechRecognition,
        browserSupportsContinuousListening
    } = useSpeechRecognition({clearTranscriptOnListen: false});

    const timestampRef = useRef(null);
    const formattedDatetime = (datetime) => Intl.DateTimeFormat('en-US', { dateStyle: 'short', timeStyle: 'medium' }).format(datetime ?? new Date());
    const formaatedTimestamp = useCallback(() => `<span class="timestamp">${formattedDatetime(timestampRef.current)}</span>`, []);

    const onStartListen = (async(e) => {
        setListeningEnabled(true);
    });

    const onStopListen = ((e) => {
        setListeningEnabled(false);
    });

    const onTextListenClear = () => {
        handleResetTranscript('');
    };

    const handleResetTranscript = useCallback((text) => {
        timestampRef.current = null;
        setSavedText(text);
        resetTranscript();
    },[setSavedText, resetTranscript]);

    const getFullTranscript = useCallback(() => {
        if (finalTranscript) {
            const fullText = [savedText, formaatedTimestamp(), finalTranscript].filter(Boolean).join('<br>');
            return fullText;
        }

        if (!timestampRef.current) {
            timestampRef.current = new Date();
        }

        if (transcript) {
            return [savedText, formaatedTimestamp(), transcript].filter(Boolean).join('<br>');
        }

        return [savedText].filter(Boolean).join('<br>');
    }, [savedText, transcript, finalTranscript, formaatedTimestamp]);

    const saveTranscript = useCallback(() => {
        if (transcript){
            handleResetTranscript(getFullTranscript);
        }
    }, [transcript, getFullTranscript, handleResetTranscript]);

    useEffect(() => {
        if (!disabled && listeningEnabled && !listening) {
            SpeechRecognition.startListening({ continuous: browserSupportsContinuousListening, interimResults: true, language:'en-US' });
        }
        if ((disabled || !listeningEnabled) && listening) {
            SpeechRecognition.stopListening();
        }
    }, [listeningEnabled, listening, browserSupportsContinuousListening, disabled]);

    useEffect(() => {
        if (finalTranscript) {
            saveTranscript();
        }
    }, [finalTranscript, saveTranscript]);

    useEffect(() => {
        if (initListen && !listeningEnabled) {
            onStartListen();
        }
    },[initListen, listeningEnabled])

    useEffect(() => {
        // const handleVisibilityChange = () => {
        //     if (document.visibilityState === 'hidden') {
        //         saveTranscript();
        //     }
        // };
        
        window.addEventListener('beforeunload', saveTranscript);
        //document.addEventListener('visibilitychange', handleVisibilityChange);
    
        return () => {
            window.removeEventListener('beforeunload', saveTranscript);
            //document.removeEventListener('visibilitychange', handleVisibilityChange);
        };    
    },[saveTranscript])

    return { textToListen: getFullTranscript(), listening, onStartListen, onStopListen, onTextListenClear, isSupport: browserSupportsSpeechRecognition && browserSupportsContinuousListening};
}
