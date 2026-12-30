import { useEffect, useEffectEvent, useReducer, useRef, useState } from 'react';
import { useLocalStorage } from '../../components/settings/settings.hook';
import { SettingEnum } from '../../enum/SwttingEnum';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import logger from '../../logger';

export function useTextToListen({ disabled }) {
    const timestampInterval = 120000; // 2 minutes
    const initListen = (localStorage.getItem(SettingEnum.INIT_LISTEN) === 'true') && !disabled;
    const profanityLevel = localStorage.getItem(SettingEnum.PROFANITY_LEVEL, 0)
    const [savedText, setSavedText] = useLocalStorage(SettingEnum.TRANSCRIPT);
    const [listeningEnabled, setListeningEnabled] = useState(false);
    const timestampRef = useRef(null);
    const [, forceUpdate] = useReducer(x => x + 1, 0);
    const formattedDatetime = (datetime) => Intl.DateTimeFormat('en-US', { dateStyle: 'short', timeStyle: 'medium' }).format(datetime ?? new Date());
    const formaatedTimestamp = () => `<span class="timestamp">${formattedDatetime(timestampRef.current[0])}</span>`;
    const {
        listening,
        transcript,
        finalTranscript,
        resetTranscript,
        browserSupportsSpeechRecognition,
        browserSupportsContinuousListening
    } = useSpeechRecognition({clearTranscriptOnListen: false});

    const getFullTranscript = () => {
        if (!transcript) {
            return savedText;
        }

        if (timestampRef.current === null) {
            timestampRef.current = [new Date(), true];
        }

        const fullTranscript = [savedText];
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
            logger.info('listen stopped and aborted.');
        }

        if (!disabled && listeningEnabled && !listening) {
            const recognition = SpeechRecognition.getRecognition();
            if (recognition) {
                recognition.unspokenPunctuation = true;
                recognition.maxAlternatives = profanityLevel;
            }
            SpeechRecognition.startListening({ continuous: browserSupportsContinuousListening, interimResults: true, language:'en-US' });
            logger.info('listen started.');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [listeningEnabled, listening, disabled]);

    useEffect(() => {
        const updateProfanity = async() => {
            setListeningEnabled(false);
            forceUpdate();
            setListeningEnabled(true);
            forceUpdate();
            logger.info('profanity changed: listen restarted.');
        }

        if (listening && listeningEnabled) {
            updateProfanity();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[profanityLevel])

    useEffectEvent(() => {
        const handleBeforeUnload = (e) => {
            saveTranscript()
            logger.info('listen before unload - transcript saved.');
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
        isSupport: browserSupportsSpeechRecognition && browserSupportsContinuousListening
    };
}