import { PrimaryButton } from "./PrimaryButton";

type ErrorStateProps = {
  title: string;
  text: string;
  retryLabel?: string;
  onRetry?: () => void;
};

export function ErrorState({ title, text, retryLabel, onRetry }: ErrorStateProps) {
  return (
    <div className="vk-state" role="alert">
      <h2>{title}</h2>
      <p>{text}</p>
      {onRetry && retryLabel ? <PrimaryButton onClick={onRetry}>{retryLabel}</PrimaryButton> : null}
    </div>
  );
}
