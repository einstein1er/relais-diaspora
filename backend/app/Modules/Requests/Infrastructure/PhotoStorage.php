<?php
namespace App\Modules\Requests\Infrastructure;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;

/** Photos : type + taille controles, metadonnees (EXIF) supprimees par re-encodage GD. Disque prive. */
class PhotoStorage
{
    private const MAX_BYTES = 5 * 1024 * 1024;

    public function store(UploadedFile $file): array
    {
        $mime = $file->getMimeType();
        if (! in_array($mime, ['image/jpeg', 'image/png'], true)) throw new InvalidArgumentException('Type de fichier refuse');
        if ($file->getSize() > self::MAX_BYTES) throw new InvalidArgumentException('Fichier trop lourd');

        $img = @imagecreatefromstring(file_get_contents($file->getRealPath()));
        if (! $img) throw new InvalidArgumentException('Image invalide');
        ob_start();
        $mime === 'image/png' ? imagepng($img) : imagejpeg($img, null, 85);
        $bin = ob_get_clean();
        imagedestroy($img);

        $path = 'proofs/'.bin2hex(random_bytes(16)).($mime === 'image/png' ? '.png' : '.jpg');
        Storage::disk('local')->put($path, $bin);
        return ['path' => $path, 'mime' => $mime, 'size_bytes' => strlen($bin)];
    }
}
