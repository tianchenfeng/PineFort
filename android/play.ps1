param([string]$Adb='adb',[Parameter(ValueFromRemainingArguments=$true)][string[]]$Steps)
# Normalized touch coordinates, restricted to the game in the foreground.
Add-Type -AssemblyName System.Drawing
$size=& $Adb shell wm size | Select-Object -Last 1
if ($size -notmatch '(\d+)x(\d+)'){throw 'Display size unavailable'}
$w=[int]$Matches[1]
$h=[int]$Matches[2]
foreach($step in $Steps){
    $activity=& $Adb shell dumpsys activity activities | Select-String 'topResumedActivity|mResumedActivity' | Select-Object -First 1
    if ($activity -notmatch 'com\.pinevalley\.fort/'){throw 'Game is not in foreground'}
    $a=$step.Split(',')
    if($a[0] -eq 'shot'){
        $tmp="$env:TEMP\opencode\fort-game.png"
        cmd /c "`"$Adb`" exec-out screencap -p > `"$tmp`""
        $pic=[Drawing.Image]::FromFile($tmp)
        $small=$pic.GetThumbnailImage(385,[int](385*$h/$w),$null,[IntPtr]::Zero)
        $small.Save("$pwd\phone-game.png",[Drawing.Imaging.ImageFormat]::Png)
        $small.Dispose()
        $pic.Dispose()
    }elseif($a[0] -eq 'tap'){
        & $Adb shell input tap ([int]($w*[double]$a[1])) ([int]($h*[double]$a[2]))
    }elseif($a[0] -eq 'move'){
        # Swipe into the stick and hold at its edge rather than ramping up from center.
        $x=[int]($w*(.215+.088*[double]$a[1]))
        $y=[int]($h*.94-$w*(.145-.088*[double]$a[2]))
        & $Adb shell input swipe $x $y $x $y $a[3]
    }
}
