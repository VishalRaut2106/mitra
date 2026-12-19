param([switch]$Speak)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
if ($Speak) {
    $speaker = [System.Speech.Synthesis.SpeechSynthesizer]::new()
    try { $speaker.Speak([Console]::ReadLine()) } finally { $speaker.Dispose() }
    exit
}
$culture = [Globalization.CultureInfo]::GetCultureInfo('en-US')
$engine = [System.Speech.Recognition.SpeechRecognitionEngine]::new($culture)
try {
    $engine.LoadGrammar([System.Speech.Recognition.DictationGrammar]::new())
    $wakePath = Join-Path $PSScriptRoot 'wake.json'
    if (Test-Path $wakePath) {
        try {
            $spec = Get-Content -Raw $wakePath | ConvertFrom-Json
            $phrases = [Collections.Generic.List[string]]::new()
            foreach ($cmd in $spec.commands.PSObject.Properties.Value) {
                foreach ($phrase in $cmd) { $phrases.Add($phrase) }
            }
            foreach ($extra in @(
                'open notepad', 'open chrome', 'open edge', 'open file manager',
                'open file explorer', 'open settings', 'open calculator',
                'notepad kholo', 'chrome kholo', 'file manager kholo',
                'scroll down', 'scroll up', 'neeche scroll karo', 'upar scroll karo',
                'screenshot lo', 'copy karo', 'paste karo', 'stop'
            )) { $phrases.Add($extra) }
            if ($phrases.Count -gt 0) {
                $gb = [System.Speech.Recognition.GrammarBuilder]::new()
                $gb.Culture = $culture
                $gb.Append([System.Speech.Recognition.Choices]::new($phrases.ToArray()))
                $cmdGrammar = [System.Speech.Recognition.Grammar]::new($gb)
                $cmdGrammar.Priority = 10
                $engine.LoadGrammar($cmdGrammar)
            }
        } catch {}
    }
    $engine.SetInputToDefaultAudioDevice()
    $engine.InitialSilenceTimeout = [TimeSpan]::Zero
    $engine.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(450)
    $engine.EndSilenceTimeoutAmbiguous = [TimeSpan]::FromMilliseconds(500)
    $null = Register-ObjectEvent -InputObject $engine -EventName SpeechHypothesized -SourceIdentifier Hyp
    $null = Register-ObjectEvent -InputObject $engine -EventName SpeechRecognized -SourceIdentifier Rec
    $null = Register-ObjectEvent -InputObject $engine -EventName SpeechRecognitionRejected -SourceIdentifier Rej
    $null = Register-ObjectEvent -InputObject $engine -EventName RecognizeCompleted -SourceIdentifier Done
    $engine.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple)
    [Console]::WriteLine('READY')
    [Console]::Out.Flush()
    while ($true) {
        $ev = Wait-Event -Timeout 30
        if ($null -eq $ev) { break }
        $sid = $ev.SourceIdentifier
        $evArgs = $ev.SourceEventArgs
        Remove-Event -EventIdentifier $ev.EventIdentifier
        if ($sid -eq 'Hyp' -and $null -ne $evArgs.Result -and $evArgs.Result.Text) {
            [Console]::WriteLine('PARTIAL ' + $evArgs.Result.Text)
            [Console]::Out.Flush()
        } elseif ($sid -eq 'Rec' -and $null -ne $evArgs.Result -and $evArgs.Result.Text -and $evArgs.Result.Confidence -ge 0.12) {
            [Console]::WriteLine('TEXT ' + $evArgs.Result.Text)
            [Console]::Out.Flush()
        } elseif ($sid -eq 'Rej' -and $null -ne $evArgs.Result) {
            $alt = $evArgs.Result.Alternates | Select-Object -First 1
            if ($null -ne $alt -and $alt.Text -and $alt.Confidence -ge 0.10) {
                [Console]::WriteLine('TEXT ' + $alt.Text)
                [Console]::Out.Flush()
            }
        } elseif ($sid -eq 'Done') {
            break
        }
    }
} finally {
    try { $engine.RecognizeAsyncCancel() } catch {}
    Get-EventSubscriber | Unregister-Event -Force -ErrorAction SilentlyContinue
    $engine.Dispose()
}
