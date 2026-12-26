# encode.sh <out.mp4> <crf>
FF=$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')
"$FF" -y -loglevel error -framerate 60 -i ../n/frames/%05d.jpg -vf "scale=1920:1080:in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd,format=yuv420p" -c:v libx264 -preset medium -crf $2 -profile:v high -level 4.2 -g 120 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart -an "$1"
