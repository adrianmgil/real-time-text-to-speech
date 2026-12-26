import './ContentEditor.css'
import { useEffect, useReducer, useRef, useState } from 'react';
import { ReactComponent as TrashIcon } from './trash.svg';
import ContentEditable from 'react-contenteditable';

function ContentEditor({
    className,
    html,
    disabled,
    height,
    onChange,
    onClear,
    allowEdit = true,
    indexLocked = null,
    components = null,
}) {
    const [scrollLocked, setScrollLocked] = useState(false);
    const editorRef = useRef(null);
    const htmlRegex = /<\/?[a-z][\s\S]*|\/?[a-z][\s\S]*>/i;
    const [, forceUpdate] = useReducer(x => x + 1, 0);

    const handlePaste = (e) => {
        e.preventDefault();
        if (isLocked()) {
            return;
        }

        if (!disabled && allowEdit) {
            const text = e.clipboardData.getData('text/plain');
            const contained = htmlRegex.test(text);
            const selection = window.getSelection();
            if (!contained && selection && selection.rangeCount){
                const range = selection.getRangeAt(0);
                selection.deleteFromDocument();
                const textNode = document.createTextNode(text);
                range.insertNode(textNode);
                selection.collapseToEnd(false);
            }
        }
    }

    const handleChange = (e) => {
        if (isLocked()) {
            onChange(editorRef.current.lastHtml);
            moveCursorToEnd();
            forceUpdate();
            return;
        }
        onChange(e);
    }

    const isLocked = (extraLength = 0) => {
        if (indexLocked > 0) {
            const editor = editorRef.current.el.current;
            const selection = window.getSelection();
            const range = selection.getRangeAt(0);
            const preSelectionRange = range.cloneRange();
            preSelectionRange.selectNodeContents(editor);
            preSelectionRange.setEnd(range.startContainer, range.startOffset);
            const currentLength = preSelectionRange.toString().length;

            return  !editorRef.current.lastHtml
                || (currentLength === 0 && range.startContainer.textContent !== '')
                || (currentLength !== 0 && currentLength < indexLocked + extraLength);
        }
        return false;
    }

    const handleSelect = (e) => {
        if (e.nativeEvent.type === 'mouseup' && isLocked()) {
            const selection = window.getSelection();
            if (selection.toString().length === 0) {
                moveCursorToEnd();
                return;
            }
        }
    };
        
    const moveCursorToEnd = () => {
        const length = editorRef.current.lastHtml.length;
        if (length) {
            const editor = editorRef.current.el.current;
            const endRange = document.createRange();
            endRange.selectNodeContents(editor);
            endRange.collapse(false);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(endRange);
        }
    }

    const scrollContainerDown = () => {
        if (editorRef.current) {
            editorRef.current.el.current.scrollTo({
                top: editorRef.current.el.current.scrollHeight,
                behavior: 'smooth',
            });
        }
    };

    const handleToggleScrollLocked = () => {
        setScrollLocked(!scrollLocked);
    }

    useEffect(() => {
        if (!scrollLocked) {
            scrollContainerDown();
        }
    }, [html, scrollLocked]);

    return (
        <div className={'content-editor-contrainer'} style={{ height: height }}>
            <ContentEditable
                html={html ?? ''}
                className={className}
                tagName='div'
                disabled={disabled}
                onChange={handleChange}
                onPaste={handlePaste}
                draggable={false}
                onMouseDown={handleToggleScrollLocked}
                onSelect={handleSelect}
                ref={editorRef} />
            <TrashIcon
                className='buttonClear'
                onMouseDown={onClear} />
            { components }
        </div>
    );
}

export default ContentEditor;