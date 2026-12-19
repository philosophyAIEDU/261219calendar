import { Button } from './Button';
import { Modal } from './Modal';

export interface ConfirmChoice<T extends string> {
  value: T;
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
}

interface ConfirmDialogProps<T extends string> {
  title: string;
  message: string;
  choices: ConfirmChoice<T>[];
  onChoose: (value: T | null) => void;
}

/** 확인 창. 선택지를 여러 개 줄 수 있다(반복 일정 삭제: 이 일정만 / 이후 모두 / 전체). */
export function ConfirmDialog<T extends string>({ title, message, choices, onChoose }: ConfirmDialogProps<T>) {
  return (
    <Modal
      title={title}
      size="sm"
      role="alertdialog"
      onClose={() => onChoose(null)}
      footer={
        <>
          <Button onClick={() => onChoose(null)}>취소</Button>
          {choices.map((c) => (
            <Button key={c.value} variant={c.variant ?? 'primary'} onClick={() => onChoose(c.value)}>
              {c.label}
            </Button>
          ))}
        </>
      }
    >
      <p className="whitespace-pre-wrap">{message}</p>
    </Modal>
  );
}
