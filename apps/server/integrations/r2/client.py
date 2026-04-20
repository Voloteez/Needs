"""
Cloudflare R2 Storage Client.

Real implementation for production use.
Per 05-integrations.md - S3-compatible object storage for files.
"""

import logging
from typing import Any

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from config import settings

logger = logging.getLogger(__name__)


class R2Error(Exception):
    """Base exception for R2 storage errors."""
    pass


class R2Client:
    """Cloudflare R2 storage client using S3-compatible API."""

    # File size limits
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

    # Allowed MIME types
    ALLOWED_MIME_TYPES = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "application/pdf",
    ]

    def __init__(self):
        self.account_id = settings.R2_ACCOUNT_ID
        self.access_key_id = settings.R2_ACCESS_KEY_ID
        self.secret_access_key = settings.R2_SECRET_ACCESS_KEY
        self.bucket_name = settings.R2_BUCKET_NAME

        if not all([self.account_id, self.access_key_id, self.secret_access_key]):
            raise ValueError("R2 credentials not configured")

        # R2 endpoint
        self.endpoint_url = f"https://{self.account_id}.r2.cloudflarestorage.com"

        # Public URL for accessing files (if configured with custom domain)
        self.public_url = f"https://uploads.needs.app"  # Configure in settings if needed

        # Create boto3 S3 client
        self.s3 = boto3.client(
            "s3",
            endpoint_url=self.endpoint_url,
            aws_access_key_id=self.access_key_id,
            aws_secret_access_key=self.secret_access_key,
            config=Config(signature_version="s3v4"),
        )

    async def upload_file(
        self,
        key: str,
        data: bytes,
        content_type: str,
    ) -> str:
        """
        Upload a file to R2.

        Args:
            key: Storage key (path)
            data: File contents
            content_type: MIME type

        Returns:
            Public URL of the uploaded file

        Raises:
            R2Error: If upload fails or validation fails
        """
        # Validate file size
        if len(data) > self.MAX_FILE_SIZE:
            raise R2Error(f"File too large. Maximum size is {self.MAX_FILE_SIZE // (1024*1024)}MB")

        # Validate content type
        if content_type not in self.ALLOWED_MIME_TYPES:
            raise R2Error(f"File type not allowed. Allowed types: {', '.join(self.ALLOWED_MIME_TYPES)}")

        try:
            self.s3.put_object(
                Bucket=self.bucket_name,
                Key=key,
                Body=data,
                ContentType=content_type,
            )

            url = f"{self.public_url}/{key}"
            logger.info(f"Uploaded file to R2: {key}")
            return url

        except ClientError as e:
            logger.error(f"R2 upload error: {e}")
            raise R2Error(f"Failed to upload file: {e}")
        except Exception as e:
            logger.error(f"R2 upload error: {e}")
            raise R2Error(f"Failed to upload file: {e}")

    async def get_signed_url(
        self,
        key: str,
        expires_in: int = 3600,
    ) -> str:
        """
        Generate a presigned URL for downloading a file.

        Args:
            key: Storage key (path)
            expires_in: URL expiration in seconds (default 1 hour)

        Returns:
            Presigned URL
        """
        try:
            url = self.s3.generate_presigned_url(
                "get_object",
                Params={
                    "Bucket": self.bucket_name,
                    "Key": key,
                },
                ExpiresIn=expires_in,
            )
            return url

        except ClientError as e:
            logger.error(f"R2 presigned URL error: {e}")
            raise R2Error(f"Failed to generate presigned URL: {e}")

    async def generate_presigned_upload_url(
        self,
        key: str,
        content_type: str,
        expires_in: int = 3600,
    ) -> str:
        """
        Generate a presigned URL for direct upload.

        Allows frontend to upload directly to R2 without going through the API.

        Args:
            key: Storage key (path)
            content_type: Expected MIME type
            expires_in: URL expiration in seconds

        Returns:
            Presigned upload URL
        """
        if content_type not in self.ALLOWED_MIME_TYPES:
            raise R2Error(f"File type not allowed. Allowed types: {', '.join(self.ALLOWED_MIME_TYPES)}")

        try:
            url = self.s3.generate_presigned_url(
                "put_object",
                Params={
                    "Bucket": self.bucket_name,
                    "Key": key,
                    "ContentType": content_type,
                },
                ExpiresIn=expires_in,
            )
            return url

        except ClientError as e:
            logger.error(f"R2 presigned upload URL error: {e}")
            raise R2Error(f"Failed to generate presigned upload URL: {e}")

    async def delete_file(self, key: str) -> bool:
        """
        Delete a file from R2.

        Args:
            key: Storage key (path)

        Returns:
            True if deleted successfully
        """
        try:
            self.s3.delete_object(
                Bucket=self.bucket_name,
                Key=key,
            )
            logger.info(f"Deleted file from R2: {key}")
            return True

        except ClientError as e:
            logger.error(f"R2 delete error: {e}")
            return False
        except Exception as e:
            logger.error(f"R2 delete error: {e}")
            return False

    async def file_exists(self, key: str) -> bool:
        """
        Check if a file exists in R2.

        Args:
            key: Storage key (path)

        Returns:
            True if file exists
        """
        try:
            self.s3.head_object(
                Bucket=self.bucket_name,
                Key=key,
            )
            return True
        except ClientError as e:
            if e.response.get("Error", {}).get("Code") == "404":
                return False
            raise R2Error(f"Failed to check file existence: {e}")

    def get_knowledge_item_path(
        self,
        property_id: str,
        knowledge_item_id: str,
        filename: str,
    ) -> str:
        """
        Get the storage path for a knowledge item attachment.

        Args:
            property_id: Property UUID
            knowledge_item_id: Knowledge item UUID
            filename: Original filename

        Returns:
            Storage key path
        """
        # Sanitize filename
        safe_filename = "".join(c for c in filename if c.isalnum() or c in "._-")
        return f"properties/{property_id}/knowledge/{knowledge_item_id}/{safe_filename}"

    def get_qr_code_path(self, property_id: str) -> str:
        """
        Get the storage path for a property's QR code.

        Args:
            property_id: Property UUID

        Returns:
            Storage key path
        """
        return f"properties/{property_id}/qr/guest-link.png"

    def get_photo_path(
        self,
        property_id: str,
        photo_id: str,
        extension: str = "jpg",
    ) -> str:
        """
        Get the storage path for a property photo.

        Args:
            property_id: Property UUID
            photo_id: Photo UUID
            extension: File extension

        Returns:
            Storage key path
        """
        return f"properties/{property_id}/photos/{photo_id}.{extension}"

    async def list_files(
        self,
        prefix: str,
        max_keys: int = 100,
    ) -> list[dict[str, Any]]:
        """
        List files with a given prefix.

        Args:
            prefix: Key prefix to filter by
            max_keys: Maximum number of results

        Returns:
            List of file metadata dicts
        """
        try:
            response = self.s3.list_objects_v2(
                Bucket=self.bucket_name,
                Prefix=prefix,
                MaxKeys=max_keys,
            )

            files = []
            for obj in response.get("Contents", []):
                files.append({
                    "key": obj["Key"],
                    "size": obj["Size"],
                    "last_modified": obj["LastModified"],
                })

            return files

        except ClientError as e:
            logger.error(f"R2 list error: {e}")
            raise R2Error(f"Failed to list files: {e}")
